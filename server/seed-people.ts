// Seeds the 26 people whose QR codes are already printed. Safe to re-run: existing slugs are skipped.
// Only facts found in /data or given in the brief. Nothing guessed. Empty fields stay hidden on the profile.
import './env.ts';
import { db } from './db.ts';

import { PEOPLE } from './people-26.ts';

const cols = ['slug', 'name', 'display_name', 'chapter', 'business_name', 'category', 'phone', 'email', 'website', 'address', 'about'];
const ins = db.prepare(
  `INSERT OR IGNORE INTO people (${cols.join(',')}, socials, status, qr_generated_at)
   VALUES (${cols.map(() => '?').join(',')}, ?, 'active', CURRENT_TIMESTAMP)`,
);
let added = 0;
for (const p of PEOPLE) {
  const socials = p.x ? { x: p.x } : {};
  added += Number(ins.run(...cols.map((c) => p[c] ?? null), JSON.stringify(socials)).changes);
}
console.log(`Seeded ${added} new people (${PEOPLE.length - added} already existed). All ${PEOPLE.length} slugs are locked.`);
