// Loads everyone whose QR code is printed, from printed-people.ts. Safe to re-run after that file changes:
// - missing people are added, with their slug locked (QR already printed);
// - people never edited in the admin are brought fully up to date;
// - people an admin has edited only get their empty fields filled, so admin changes are never overwritten.
// Photos and logos come from server/seed-assets/ and are copied into public/uploads/.
import './env.ts';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { db, type Row } from './db.ts';
import { PEOPLE } from './printed-people.ts';

const FIELDS = ['name', 'display_name', 'group_name', 'chapter', 'business_name', 'category', 'phone', 'whatsapp',
  'email', 'website', 'address', 'about', 'asks', 'gives', 'photo', 'logo'] as const;

const ASSETS = resolve(import.meta.dirname, 'seed-assets');
const UPLOADS = resolve(import.meta.dirname, 'public/uploads');
mkdirSync(UPLOADS, { recursive: true });

/** Copies a seed image into uploads under a name taken from its contents, so re-runs reuse the same file. */
function asset(file?: string) {
  if (!file) return null;
  const src = resolve(ASSETS, file);
  const ext = extname(file).toLowerCase().replace('.jpeg', '.jpg');
  if (!['.jpg', '.png', '.webp'].includes(ext)) throw new Error(`${file}: use .jpg, .png or .webp`);
  const name = createHash('sha256').update(readFileSync(src)).digest('hex').slice(0, 24) + ext;
  if (!existsSync(resolve(UPLOADS, name))) copyFileSync(src, resolve(UPLOADS, name));
  return `/uploads/${name}`;
}

const find = db.prepare('SELECT * FROM people WHERE slug = ?');
const insert = db.prepare(
  `INSERT INTO people (slug, ${FIELDS.join(',')}, socials, status, qr_generated_at)
   VALUES (?, ${FIELDS.map(() => '?').join(',')}, ?, 'active', CURRENT_TIMESTAMP)`,
);
// updated_at is left alone, so a later run still knows whether an admin has touched the row.
const update = db.prepare(`UPDATE people SET ${FIELDS.map((f) => `${f} = ?`).join(', ')}, socials = ? WHERE id = ?`);

const counts = { added: 0, updated: 0, filled: 0, unchanged: 0 };
db.exec('BEGIN');
for (const seed of PEOPLE) {
  const p: Row = { ...seed, photo: asset(seed.photo), logo: asset(seed.logo) };
  const cur = find.get(p.slug) as Row | undefined;
  if (!cur) {
    insert.run(p.slug, ...FIELDS.map((f) => p[f] ?? null), JSON.stringify(p.socials ?? {}));
    counts.added++;
    continue;
  }
  const edited = cur.updated_at !== cur.created_at;
  const curSocials = JSON.parse(cur.socials || '{}');
  const next = FIELDS.map((f) => (edited ? cur[f] || p[f] || null : p[f] ?? null));
  const socials = edited ? { ...p.socials, ...curSocials } : (p.socials ?? {});
  const changed = FIELDS.some((f, i) => (cur[f] ?? null) !== next[i]) || JSON.stringify(curSocials) !== JSON.stringify(socials);
  if (!changed) { counts.unchanged++; continue; }
  update.run(...next, JSON.stringify(socials), cur.id);
  counts[edited ? 'filled' : 'updated']++;
}
db.exec('COMMIT');

console.log(`Added ${counts.added}, updated ${counts.updated}, filled empty fields of ${counts.filled} admin-edited, unchanged ${counts.unchanged}.`);
