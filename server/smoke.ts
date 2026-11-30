// Post-deploy check. Usage: node --env-file=../.env smoke.ts https://visit.alliancecompanies.in
// Needs SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD to test the "new person gets a QR code" path.
import './env.ts';
import QRCode from 'qrcode';
import { PEOPLE } from './printed-people.ts';

const BASE = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const SITE_URL = (process.env.SITE_URL || 'https://visit.alliancecompanies.in').replace(/\/$/, '');
let failed = 0;
const check = (ok: boolean, label: string) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`); if (!ok) failed++; };

// 1. All 26 printed URLs load the right person.
for (const p of PEOPLE) {
  const res = await fetch(`${BASE}/${p.slug}`);
  const html = await res.text();
  check(res.status === 200 && html.includes(p.name), `/${p.slug} shows ${p.name}`);
}

// 2. /admin needs a login.
const admin = await fetch(`${BASE}/admin`, { redirect: 'manual' });
check([302, 303, 307, 308].includes(admin.status) && (admin.headers.get('location') || '').includes('/login'), '/admin redirects to /login when logged out');
const api = await fetch(`${BASE}/api/admin/people`);
check(api.status === 401, '/api/admin/people refuses requests without a login');

// 3. A new person gets a working QR code.
const login = await fetch(`${BASE}/api/auth/login`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: process.env.SUPER_ADMIN_EMAIL, password: process.env.SUPER_ADMIN_PASSWORD }),
});
const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
check(login.ok, 'Super Admin can log in');
if (login.ok) {
  const h = { cookie, 'Content-Type': 'application/json' };
  const name = `Smoke Test ${Date.now()}`;
  const created = await (await fetch(`${BASE}/api/admin/people`, { method: 'POST', headers: h, body: JSON.stringify({ name }) })).json();
  const page = await fetch(`${BASE}/${created.slug}`);
  check(page.ok && (await page.text()).includes(name), `new person's profile /${created.slug} loads`);
  const svg = await (await fetch(`${BASE}/api/admin/qr/${created.slug}.svg`, { headers: h })).text();
  check(svg === await QRCode.toString(`${SITE_URL}/${created.slug}`, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }), `QR code encodes ${SITE_URL}/${created.slug}`);
  const png = await fetch(`${BASE}/api/admin/qr/${created.slug}.png`, { headers: h });
  check(png.ok && png.headers.get('content-type') === 'image/png', 'QR PNG downloads');
  await fetch(`${BASE}/api/admin/people/${created.id}`, { method: 'DELETE', headers: h });
}

console.log(failed ? `\n${failed} checks failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
