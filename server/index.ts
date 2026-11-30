import './env.ts';
import express, { type Request, type Response, type NextFunction } from 'express';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import QRCode from 'qrcode';
import JSZip from 'jszip';
import { db, tx, rowToPerson, PERSON_FIELDS, SOCIALS, type Row } from './db.ts';
import { slugify, slugShapeError } from './slug.ts';

const PORT = Number(process.env.API_PORT || 4000);
const SITE_URL = (process.env.SITE_URL || 'https://visit.alliancecompanies.in').replace(/\/$/, '');
const UPLOAD_DIR = resolve(import.meta.dirname, 'public/uploads');
const PROD = process.env.NODE_ENV === 'production';
mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(UPLOAD_DIR, {
  maxAge: '365d', immutable: true, // file names are random, never reused
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

class HttpError extends Error {
  status: number;
  extra: object;
  constructor(status: number, message: string, extra: object = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}
const q = (sql: string) => db.prepare(sql);

// ---------- auth ----------

function hashPassword(pw: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
}
function checkPassword(pw: string, stored: string | null) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  const got = scryptSync(pw, salt, 64);
  return timingSafeEqual(got, Buffer.from(hash, 'hex'));
}
function passwordError(pw: unknown) {
  return typeof pw === 'string' && pw.length >= 10 ? null : 'Use a password of at least 10 characters.';
}

const SESSION_DAYS = 30;
function startSession(res: Response, adminId: number) {
  const token = randomBytes(32).toString('hex');
  q('DELETE FROM sessions WHERE expires < ?').run(Date.now());
  q('INSERT INTO sessions (token, admin_id, expires) VALUES (?,?,?)').run(token, adminId, Date.now() + SESSION_DAYS * 864e5);
  res.cookie('sid', token, { httpOnly: true, sameSite: 'lax', secure: PROD, maxAge: SESSION_DAYS * 864e5, path: '/' });
}
function cookie(req: Request, name: string) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m?.[1];
}
function currentAdmin(req: Request): Row | undefined {
  const sid = cookie(req, 'sid');
  if (!sid) return;
  return q(`SELECT a.id, a.email, a.name, a.role FROM sessions s JOIN admins a ON a.id = s.admin_id
            WHERE s.token = ? AND s.expires > ? AND a.active = 1`).get(sid, Date.now()) as Row | undefined;
}
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const admin = currentAdmin(req);
  if (!admin) return res.status(401).json({ error: 'Log in to continue.' });
  res.locals.admin = admin;
  next();
}
function requireSuper(req: Request, res: Response, next: NextFunction) {
  if (res.locals.admin?.role !== 'super_admin') return res.status(403).json({ error: 'Only a Super Admin can manage admin accounts.' });
  next();
}

// ponytail: in-memory login throttle, resets on restart. Enough for one server.
const fails = new Map<string, { n: number; until: number }>();
app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const f = fails.get(email);
  if (f && f.n >= 8 && f.until > Date.now()) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  const admin = q('SELECT * FROM admins WHERE email = ?').get(email) as Row | undefined;
  if (!admin || !admin.active || !checkPassword(String(req.body?.password || ''), admin.password_hash)) {
    fails.set(email, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 15 * 6e4 });
    return res.status(401).json({ error: 'Email or password is wrong.' });
  }
  fails.delete(email);
  startSession(res, admin.id);
  res.json({ ok: true });
});

app.post('/api/auth/logout', (req, res) => {
  const sid = cookie(req, 'sid');
  if (sid) q('DELETE FROM sessions WHERE token = ?').run(sid);
  res.clearCookie('sid', { path: '/' }).json({ ok: true });
});

app.get('/api/auth/me', requireAdmin, (_req, res) => res.json(res.locals.admin));

app.get('/api/auth/setup/:token', (req, res) => {
  const a = q('SELECT email FROM admins WHERE setup_token = ? AND setup_expires > ? AND active = 1').get(req.params.token, Date.now());
  if (!a) return res.status(404).json({ error: 'This link has expired or was already used. Ask a Super Admin for a new one.' });
  res.json(a);
});

app.post('/api/auth/setup', (req, res) => {
  const a = q('SELECT id FROM admins WHERE setup_token = ? AND setup_expires > ? AND active = 1').get(String(req.body?.token || ''), Date.now()) as Row | undefined;
  if (!a) return res.status(404).json({ error: 'This link has expired or was already used. Ask a Super Admin for a new one.' });
  const err = passwordError(req.body?.password);
  if (err) return res.status(400).json({ error: err });
  q('UPDATE admins SET password_hash = ?, setup_token = NULL, setup_expires = NULL WHERE id = ?').run(hashPassword(req.body.password), a.id);
  startSession(res, a.id);
  res.json({ ok: true });
});

// ---------- admin accounts (Super Admin) ----------

function setupLink(adminId: number) {
  const token = randomBytes(24).toString('hex');
  q('UPDATE admins SET setup_token = ?, setup_expires = ? WHERE id = ?').run(token, Date.now() + 7 * 864e5, adminId);
  return `${SITE_URL}/set-password?token=${token}`;
}

app.get('/api/admin/users', requireAdmin, requireSuper, (_req, res) => {
  res.json(q(`SELECT id, email, name, role, active, created_at, password_hash IS NULL AS pending FROM admins ORDER BY created_at`).all());
});

app.post('/api/admin/users', requireAdmin, requireSuper, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  const role = req.body?.role === 'super_admin' ? 'super_admin' : 'admin';
  if (q('SELECT 1 FROM admins WHERE email = ?').get(email)) throw new HttpError(409, 'An admin with this email already exists.');
  const { lastInsertRowid } = q('INSERT INTO admins (email, name, role) VALUES (?,?,?)').run(email, String(req.body?.name || '').trim() || null, role);
  res.json({ link: setupLink(Number(lastInsertRowid)) });
});

app.post('/api/admin/users/:id/reset', requireAdmin, requireSuper, (req, res) => {
  const id = Number(req.params.id);
  if (!q('SELECT 1 FROM admins WHERE id = ?').get(id)) throw new HttpError(404, 'Admin not found.');
  q('DELETE FROM sessions WHERE admin_id = ?').run(id);
  q('UPDATE admins SET password_hash = NULL WHERE id = ?').run(id);
  res.json({ link: setupLink(id) });
});

app.patch('/api/admin/users/:id', requireAdmin, requireSuper, (req, res) => {
  const id = Number(req.params.id);
  if (id === res.locals.admin.id) throw new HttpError(400, 'You cannot change your own account here.');
  const { active, role } = req.body || {};
  if (active !== undefined) {
    q('UPDATE admins SET active = ? WHERE id = ?').run(active ? 1 : 0, id);
    if (!active) q('DELETE FROM sessions WHERE admin_id = ?').run(id);
  }
  if (role === 'admin' || role === 'super_admin') q('UPDATE admins SET role = ? WHERE id = ?').run(role, id);
  res.json({ ok: true });
});

// ---------- people ----------

const clean = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : typeof v === 'number' ? String(v) : null);
const SOCIAL_BASE: Record<string, string> = {
  linkedin: 'https://www.linkedin.com/in/', instagram: 'https://www.instagram.com/',
  facebook: 'https://www.facebook.com/', x: 'https://x.com/', youtube: 'https://www.youtube.com/@',
};
function cleanUrl(v: unknown, field: string) {
  const s = clean(v);
  if (!s) return null;
  const url = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try { new URL(url); } catch { throw new HttpError(400, `${field} is not a valid web address.`); }
  return url;
}

/** Validates and normalises a person from the admin form or an import row. */
function cleanPerson(body: Row) {
  const p: Row = {};
  for (const f of PERSON_FIELDS) p[f] = clean(body[f]);
  if (!p.name) throw new HttpError(400, 'Name is required.');
  p.status = p.status === 'inactive' ? 'inactive' : 'active';
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) throw new HttpError(400, 'Email is not a valid address.');
  p.website = cleanUrl(p.website, 'Website');
  for (const f of ['photo', 'logo']) if (p[f] && !/^\/uploads\/[a-f0-9]{24}\.(webp|png|jpg)$/.test(p[f])) throw new HttpError(400, `Upload the ${f} again.`);
  const socials: Row = {};
  for (const k of SOCIALS) {
    const v = clean(body.socials?.[k]);
    if (v) socials[k] = v.startsWith('@') ? SOCIAL_BASE[k] + v.slice(1) : cleanUrl(v, k);
  }
  p.socials = JSON.stringify(socials);
  return p;
}

/** Throws if `slug` can't be used by person `id` (null for a new person). */
function assertSlugFree(slug: string, id: number | null) {
  const err = slugShapeError(slug);
  if (err) throw new HttpError(400, err, { field: 'slug' });
  const taken = q('SELECT id FROM people WHERE slug = ?').get(slug) as Row | undefined;
  if (taken && taken.id !== id) throw new HttpError(409, `The slug "${slug}" belongs to someone else.`, { field: 'slug' });
  const old = q('SELECT person_id FROM slug_redirects WHERE old_slug = ?').get(slug) as Row | undefined;
  if (old && old.person_id !== id) throw new HttpError(409, `"${slug}" is an old slug of another person and still redirects to them.`, { field: 'slug' });
}

const markQr = (ids: number[]) => {
  const st = q("UPDATE people SET qr_generated_at = CURRENT_TIMESTAMP WHERE id = ? AND qr_generated_at IS NULL");
  for (const id of ids) st.run(id);
};

// ponytail: returns everyone; the dashboard filters in the browser. Paginate past ~5,000 people.
app.get('/api/admin/people', requireAdmin, (_req, res) => {
  res.json(q(`SELECT id, slug, name, display_name, group_name, chapter, business_name, category, phone, status, qr_generated_at, photo, updated_at
              FROM people ORDER BY name COLLATE NOCASE`).all());
});

app.get('/api/admin/people/:id', requireAdmin, (req, res) => {
  const p = q(`SELECT p.*, a.email AS created_by_email FROM people p LEFT JOIN admins a ON a.id = p.created_by WHERE p.id = ?`).get(Number(req.params.id));
  if (!p) throw new HttpError(404, 'Person not found.');
  const redirects = q('SELECT old_slug FROM slug_redirects WHERE person_id = ?').all(Number(req.params.id)).map((r: Row) => r.old_slug);
  res.json({ ...rowToPerson(p as Row), old_slugs: redirects });
});

function insertPerson(p: Row, slug: string, adminId: number) {
  const cols = [...PERSON_FIELDS, 'socials', 'slug', 'created_by'];
  const { lastInsertRowid } = q(`INSERT INTO people (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
    .run(...PERSON_FIELDS.map((f) => p[f]), p.socials, slug, adminId);
  return Number(lastInsertRowid);
}

app.post('/api/admin/people', requireAdmin, (req, res) => {
  const p = cleanPerson(req.body || {});
  const slug = clean(req.body.slug) || slugify(p.name);
  assertSlugFree(slug, null);
  res.json({ id: insertPerson(p, slug, res.locals.admin.id), slug });
});

app.put('/api/admin/people/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const cur = q('SELECT slug, qr_generated_at FROM people WHERE id = ?').get(id) as Row | undefined;
  if (!cur) throw new HttpError(404, 'Person not found.');
  const p = cleanPerson(req.body || {});
  const slug = clean(req.body.slug) || cur.slug;
  tx(() => {
    if (slug !== cur.slug) {
      if (cur.qr_generated_at && !req.body.confirmSlugChange) {
        throw new HttpError(409, `A QR code for /${cur.slug} already exists and may be printed. Changing the slug keeps /${cur.slug} as a permanent redirect to /${slug}.`, { code: 'slug_locked' });
      }
      assertSlugFree(slug, id);
      if (cur.qr_generated_at) q('INSERT OR IGNORE INTO slug_redirects (old_slug, person_id) VALUES (?,?)').run(cur.slug, id);
      q('DELETE FROM slug_redirects WHERE old_slug = ? AND person_id = ?').run(slug, id); // taking an old slug back
    }
    q(`UPDATE people SET ${PERSON_FIELDS.map((f) => `${f} = ?`).join(', ')}, socials = ?, slug = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(...PERSON_FIELDS.map((f) => p[f]), p.socials, slug, id);
  });
  res.json({ id, slug });
});

app.delete('/api/admin/people/:id', requireAdmin, (req, res) => {
  q('DELETE FROM people WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/admin/meta', requireAdmin, (_req, res) => {
  const distinct = (col: string) => q(`SELECT DISTINCT ${col} AS v FROM people WHERE ${col} IS NOT NULL ORDER BY 1`).all().map((r: Row) => r.v);
  res.json({ groups: distinct('group_name'), chapters: distinct('chapter'), categories: distinct('category'), siteUrl: SITE_URL });
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const m = String(req.body?.dataUrl || '').match(/^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new HttpError(400, 'Upload a PNG, JPG or WebP image.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) throw new HttpError(400, 'Images must be under 4 MB.');
  const name = `${randomBytes(12).toString('hex')}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`;
  writeFileSync(resolve(UPLOAD_DIR, name), buf);
  res.json({ path: `/uploads/${name}` });
});

// Import: dryRun returns per-row results for the preview; a real run saves all rows or none.
app.post('/api/admin/people/import', requireAdmin, (req, res) => {
  const rows: Row[] = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (!rows.length) throw new HttpError(400, 'The file has no rows to import.');
  const seen = new Set<string>();
  const results = rows.map((row) => {
    try {
      const p = cleanPerson(row);
      const slug = clean(row.slug) || slugify(p.name);
      assertSlugFree(slug, null);
      if (seen.has(slug)) throw new HttpError(409, `"${slug}" appears twice in this file.`);
      seen.add(slug);
      return { slug, name: p.name, person: p, error: null as string | null };
    } catch (e: any) {
      return { slug: clean(row.slug) || slugify(String(row.name || '')), name: row.name, person: null, error: e.message };
    }
  });
  const errors = results.filter((r) => r.error).length;
  const preview = results.map(({ person, ...r }) => r);
  if (req.body.dryRun || errors) return res.status(errors && !req.body.dryRun ? 400 : 200).json({ results: preview, errors });
  tx(() => results.forEach((r) => insertPerson(r.person!, r.slug, res.locals.admin.id)));
  res.json({ results: preview, errors: 0, imported: results.length });
});

// ---------- QR codes ----------
// Any QR download locks the slug: once a file exists it may be printed.

const profileUrl = (slug: string) => `${SITE_URL}/${slug}`;
const qrPng = (slug: string) => QRCode.toBuffer(profileUrl(slug), { width: 1024, margin: 2, errorCorrectionLevel: 'M' });
const qrSvg = (slug: string) => QRCode.toString(profileUrl(slug), { type: 'svg', margin: 2, errorCorrectionLevel: 'M' });

app.get('/api/admin/qr/:file', requireAdmin, async (req, res) => {
  const m = String(req.params.file).match(/^(.+)\.(png|svg)$/);
  const p = m && (q('SELECT id, slug FROM people WHERE slug = ?').get(m[1]) as Row | undefined);
  if (!m || !p) throw new HttpError(404, 'Person not found.');
  markQr([p.id]);
  if (req.query.download) res.attachment(`${p.slug}.${m[2]}`);
  if (m[2] === 'png') res.type('png').send(await qrPng(p.slug));
  else res.type('svg').send(await qrSvg(p.slug));
});

app.get('/api/admin/qr-zip', requireAdmin, async (req, res) => {
  const ids = String(req.query.ids || '').split(',').map(Number).filter(Boolean);
  const people = ids.map((id) => q('SELECT id, slug FROM people WHERE id = ?').get(id) as Row).filter(Boolean);
  if (!people.length) throw new HttpError(400, 'Select at least one person.');
  const zip = new JSZip();
  for (const p of people) {
    zip.file(`png/${p.slug}.png`, await qrPng(p.slug));
    zip.file(`svg/${p.slug}.svg`, await qrSvg(p.slug));
  }
  markQr(people.map((p) => p.id));
  res.attachment(`qr-codes-${people.length}.zip`).type('zip').send(await zip.generateAsync({ type: 'nodebuffer' }));
});

app.post('/api/admin/people/:id/qr', requireAdmin, (req, res) => {
  markQr([Number(req.params.id)]);
  res.json({ ok: true });
});

// ---------- events ----------

app.get('/api/admin/events', requireAdmin, (_req, res) => {
  res.json(q(`SELECT e.*, COUNT(ep.person_id) AS people FROM events e LEFT JOIN event_people ep ON ep.event_id = e.id
              GROUP BY e.id ORDER BY e.date DESC, e.id DESC`).all());
});
app.post('/api/admin/events', requireAdmin, (req, res) => {
  const name = clean(req.body?.name);
  if (!name) throw new HttpError(400, 'Give the event a name.');
  const { lastInsertRowid } = q('INSERT INTO events (name, date) VALUES (?,?)').run(name, clean(req.body.date));
  res.json({ id: Number(lastInsertRowid) });
});
app.get('/api/admin/events/:id', requireAdmin, (req, res) => {
  const e = q('SELECT * FROM events WHERE id = ?').get(Number(req.params.id));
  if (!e) throw new HttpError(404, 'Event not found.');
  const personIds = q('SELECT person_id FROM event_people WHERE event_id = ?').all(Number(req.params.id)).map((r: Row) => r.person_id);
  res.json({ ...e, personIds });
});
app.put('/api/admin/events/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const name = clean(req.body?.name);
  if (!name) throw new HttpError(400, 'Give the event a name.');
  tx(() => {
    q('UPDATE events SET name = ?, date = ? WHERE id = ?').run(name, clean(req.body.date), id);
    q('DELETE FROM event_people WHERE event_id = ?').run(id);
    const ins = q('INSERT OR IGNORE INTO event_people (event_id, person_id) SELECT ?, id FROM people WHERE id = ?');
    for (const pid of req.body.personIds || []) ins.run(id, Number(pid));
  });
  res.json({ ok: true });
});
app.delete('/api/admin/events/:id', requireAdmin, (req, res) => {
  q('DELETE FROM events WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});
app.get('/api/admin/events/:id/export.csv', requireAdmin, (req, res) => {
  const e = q('SELECT * FROM events WHERE id = ?').get(Number(req.params.id)) as Row | undefined;
  if (!e) throw new HttpError(404, 'Event not found.');
  const cols = ['slug', 'name', 'display_name', 'group_name', 'chapter', 'business_name', 'category', 'phone', 'whatsapp', 'email', 'website', 'address', 'asks', 'gives', 'status'];
  const rows = q(`SELECT p.* FROM people p JOIN event_people ep ON ep.person_id = p.id WHERE ep.event_id = ? ORDER BY p.name COLLATE NOCASE`).all(e.id) as Row[];
  const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [[...cols, 'profile_url'], ...rows.map((r) => [...cols.map((c) => r[c]), profileUrl(r.slug)])].map((r) => r.map(cell).join(',')).join('\r\n');
  res.attachment(`${slugify(e.name) || 'event'}.csv`).type('csv').send('\ufeff' + csv);
});

// ---------- public ----------

const PUBLIC_COLS = ['slug', 'name', 'display_name', 'group_name', 'chapter', 'business_name', 'category', 'phone', 'whatsapp', 'email', 'website', 'address', 'socials', 'about', 'asks', 'gives', 'photo', 'logo'];

function findPublic(slug: string) {
  const p = q(`SELECT ${PUBLIC_COLS.join(',')}, status FROM people WHERE slug = ?`).get(slug) as Row | undefined;
  if (p) return p;
  const r = q('SELECT p.slug FROM slug_redirects r JOIN people p ON p.id = r.person_id WHERE r.old_slug = ?').get(slug) as Row | undefined;
  if (r) return { redirect: r.slug } as Row;
}

app.get('/api/public/:slug', (req, res) => {
  const p = findPublic(req.params.slug);
  if (!p) return res.status(404).json({ error: 'not_found' });
  if (p.redirect) return res.json({ redirect: p.redirect });
  if (p.status !== 'active') return res.json({ inactive: true });
  const { status, ...person } = rowToPerson(p)!;
  res.json({ person });
});

const vEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
app.get('/api/public/:slug/vcard', (req, res) => {
  const p = findPublic(req.params.slug);
  if (p?.redirect) return res.redirect(308, `/api/public/${p.redirect}/vcard`);
  if (!p || p.status !== 'active') return res.status(404).send('Not found');
  const parts = p.name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts.pop()! : '';
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0',
    `N:${vEsc(last)};${vEsc(parts.join(' '))};;;`,
    `FN:${vEsc(p.display_name || p.name)}`,
    p.business_name && `ORG:${vEsc(p.business_name)}`,
    p.category && `TITLE:${vEsc(p.category)}`,
    p.phone && `TEL;TYPE=CELL:${p.phone}`,
    p.whatsapp && p.whatsapp !== p.phone && `TEL;TYPE=CELL:${p.whatsapp}`,
    p.email && `EMAIL;TYPE=INTERNET:${p.email}`,
    p.website && `URL:${p.website}`,
    `URL:${profileUrl(p.slug)}`,
    p.address && `ADR;TYPE=WORK:;;${vEsc(p.address)};;;;`,
    (p.chapter || p.group_name) && `NOTE:${vEsc([p.chapter, p.group_name].filter(Boolean).join(' / '))}`,
    'END:VCARD',
  ].filter(Boolean);
  // ponytail: no PHOTO in the vCard (phones handle embedded webp poorly). Add a JPEG copy if people ask.
  res.attachment(`${p.slug}.vcf`).type('text/vcard').send(lines.join('\r\n') + '\r\n');
});

// ---------- errors ----------

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...err.extra });
  if (String(err?.message).includes('UNIQUE')) return res.status(409).json({ error: 'That slug or email is already taken.' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'That file is too large.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
});

// ---------- boot ----------

{
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const pw = process.env.SUPER_ADMIN_PASSWORD;
  if (email?.includes('change_me')) throw new Error('Set SUPER_ADMIN_EMAIL in .env.production to a real email before starting.');
  if (email && pw && !q('SELECT 1 FROM admins WHERE email = ?').get(email)) {
    if (passwordError(pw)) throw new Error('SUPER_ADMIN_PASSWORD must be at least 10 characters.');
    q("INSERT INTO admins (email, name, role, password_hash) VALUES (?, 'Super Admin', 'super_admin', ?)").run(email, hashPassword(pw));
    console.log(`Seeded Super Admin ${email}`);
  }
}

app.listen(PORT, '127.0.0.1', () => console.log(`API on http://127.0.0.1:${PORT}`));
