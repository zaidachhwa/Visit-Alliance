// Loads everyone whose QR code is printed, from printed-people.ts. Safe to re-run after that file changes:
// - missing people are added, with their slug locked (QR already printed);
// - people never edited in the admin are brought fully up to date;
// - people an admin has edited only get their empty fields filled, so admin changes are never overwritten.
import './env.ts';
import { db, type Row } from './db.ts';
import { PEOPLE } from './printed-people.ts';

const FIELDS = ['name', 'display_name', 'group_name', 'chapter', 'business_name', 'category', 'phone', 'whatsapp',
  'email', 'website', 'address', 'about', 'asks', 'gives'] as const;

const find = db.prepare('SELECT * FROM people WHERE slug = ?');
const insert = db.prepare(
  `INSERT INTO people (slug, ${FIELDS.join(',')}, socials, status, qr_generated_at)
   VALUES (?, ${FIELDS.map(() => '?').join(',')}, ?, 'active', CURRENT_TIMESTAMP)`,
);
// updated_at is left alone, so a later run still knows whether an admin has touched the row.
const update = db.prepare(`UPDATE people SET ${FIELDS.map((f) => `${f} = ?`).join(', ')}, socials = ? WHERE id = ?`);

const counts = { added: 0, updated: 0, filled: 0, unchanged: 0 };
db.exec('BEGIN');
for (const p of PEOPLE) {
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
