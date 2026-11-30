# Alliance Group of Companies: member profiles

Public profile for each person at `https://visit.alliancecompanies.in/<slug>` (what the QR codes open), and an admin at `/admin`.

```
web/     Next.js 16: public profile pages and the admin UI (port 3731 on the VPS, 3000 locally)
server/  Express API + SQLite (node:sqlite), QR codes, vCards, uploads (port 5024 on the VPS, 4000 locally; localhost only)
         server/data/visit.sqlite       the database
         server/public/uploads/         uploaded photos and logos
deploy/nginx.conf                       nginx site config
ecosystem.config.cjs                    pm2 config for both apps
```

Everything is served from one domain, so the login cookie works everywhere. nginx sends `/api/*` and `/uploads/*` to the API and everything else to the web app.

## Setup (local or VPS)

Needs **Node.js 22.18 or newer** (24 recommended). The API runs its `.ts` files directly.

```bash
cp .env.example .env        # then edit it, see below
npm run setup               # installs both apps and builds the web app
npm start --prefix server   # terminal 1: API (creates the Super Admin on first start)
npm start --prefix web      # terminal 2: web app
```

For local development, run `npm run dev --prefix server` and `npm run dev --prefix web` instead.

### Environment variables

There are two sets of env files:

- **API**: root `.env` (your computer) or `.env.production` (the VPS). The API reads `.env` if it exists, otherwise `.env.production`, so never upload `.env` to the VPS.
- **Web app**: `web/.env` (used by `next dev`) and `web/.env.production` (used by `next build` and `next start`), loaded by Next.js itself. These hold only `SITE_URL` and `API_URL` and contain no secrets. See `web/.env.example`.

All env files are git-ignored. Copy `.env.production` and `web/.env.production` to the VPS yourself.

| Variable | What it is | Where to get it |
|---|---|---|
| `SITE_URL` | Public address. QR codes and vCards point here. | `https://visit.alliancecompanies.in` |
| `API_URL` (web) | How the web app's server reaches the API | `http://127.0.0.1:5024` on the VPS, `http://127.0.0.1:4000` locally |
| `API_PORT` | API port | `5024` on the VPS, `4000` locally |
| `SUPER_ADMIN_EMAIL` | First Super Admin's login | Your choice |
| `SUPER_ADMIN_PASSWORD` | Their password, at least 10 characters | Your choice. Generate one with `openssl rand -base64 18`. |
| `DB_PATH` | SQLite file, relative to `server/` | `data/visit.sqlite` |
| `NODE_ENV` | `production` on the VPS, which makes cookies HTTPS-only | |

The Super Admin is created the first time the API starts. Changing these two variables later does not change the existing account.

## Deploy on the VPS

1. **DNS.** At your DNS provider for `alliancecompanies.in`, add:

   | Type | Name | Value | TTL |
   |---|---|---|---|
   | A | `visit` | your VPS's public IPv4 address | 3600 |

   Add an `AAAA` record too if the VPS has IPv6. Use a CNAME only if you'd rather point at a hostname that already resolves to the VPS (for example `CNAME visit → vps1.yourhost.com`).

2. **Copy the code, `.env.production` and `web/.env.production` to the VPS**, then install, build and load everyone with a printed QR code:

   ```bash
   # From your computer: upload the project without node_modules, .next, .env or local data.
   rsync -av --exclude node_modules --exclude .next --exclude .env --exclude server/data \
     --exclude 'server/public/uploads/*' --exclude data ./ user@VPS_IP:/var/www/visit/

   # On the VPS:
   cd /var/www/visit
   npm run setup
   npm run seed:people    # loads everyone with a printed QR code into the production database
   ```

   No rsync on Windows? Use WinSCP or `scp -r`, skipping the same folders.

3. **Run both apps under pm2** (keeps them running and restarts them on reboot). The API runs on 5024 and the web app on 3731:

   ```bash
   npm i -g pm2
   pm2 start ecosystem.config.cjs
   pm2 save && pm2 startup     # run the command pm2 startup prints
   ```

4. **nginx and HTTPS.** Install `deploy/nginx.conf`, then add a certificate. certbot adds the HTTPS parts to the file for you:

   ```bash
   sudo cp deploy/nginx.conf /etc/nginx/sites-available/visit.alliancecompanies.in
   sudo ln -s /etc/nginx/sites-available/visit.alliancecompanies.in /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d visit.alliancecompanies.in
   ```

5. **Check it.** This loads every printed QR URL, checks that `/admin` needs a login, and creates and deletes a test person to confirm their QR code works:

   ```bash
   npm run smoke -- https://visit.alliancecompanies.in
   ```

**Updating:** `git pull && npm run setup && pm2 restart ecosystem.config.cjs`.

**Logs:** `pm2 logs visit-api` or `pm2 logs visit-web`.

**Backups:** copy `server/data/visit.sqlite` and `server/public/uploads/` regularly, for example with a nightly cron job: `sqlite3 server/data/visit.sqlite ".backup /backups/visit-$(date +%F).sqlite"`.

## Adding an admin

1. Log in as a Super Admin and open **Admins**.
2. Enter their email, choose **Admin** or **Super Admin**, and select **Create access link**.
3. Send them the link by WhatsApp or email. They open it, set a password and are logged in. The link works once and expires after 7 days.

**Reset access** logs that admin out everywhere and gives you a new link. **Deactivate** blocks them at once.

## Adding people

**One at a time:** go to **People**, select **Add person** and fill in the form. The preview on the right shows the profile as it will look. The profile address (slug) is made from the name; edit it before generating the QR code if needed.

**From a spreadsheet:** go to **Import**, choose a CSV or Excel file (there's a template on the page), match the columns, then select **Check rows**. Nothing is saved until every row passes.

**QR codes:**
- Open a person and select **Generate QR code**, then download it as PNG or SVG.
- For several people, select them in the list, then choose **Download QR codes (ZIP)** or **Print QR sheet**. The sheet prints with name, group and chapter, and you can save it as a PDF from the print dialog.
- **Events** tag a set of people for a visit. From an event you can export a CSV, download a ZIP or print a sheet.

**Printed QR codes never break:**
- Once a QR code is generated or downloaded, the slug is locked.
- If you change it anyway, after a warning, the old address permanently redirects to the new one.
- To hide someone, set their status to **Inactive** instead of deleting them. Visitors then see a polite "profile not available" page.
- Reserved words (`admin`, `login`, `api`, `uploads` and others, listed in `server/slug.ts`) can never be used as slugs.

## People with printed QR codes

`server/printed-people.ts` lists everyone whose QR code is already printed: the first 26, plus batch 2 (9 additional visitors). It holds only details found in the source files.

Run `npm run seed:people` to load or update them. It's safe to run again: it adds anyone missing, brings profiles nobody has edited up to date, and only fills the empty fields of profiles an admin has edited. Everyone in the list is marked "QR generated", so their slugs are locked.

When a new batch of QR codes is printed outside the admin, add the slugs to this file and run the command again. Add details from the admin.

## Tests

`npm test` covers the slug rules. `npm run smoke -- <url>` checks a running site end to end.
