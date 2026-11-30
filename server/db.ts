import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// ponytail: SQLite file on the VPS. Fine for thousands of people and a handful of admins;
// move to Postgres only if several app servers ever need to share one database.
const file = resolve(import.meta.dirname, process.env.DB_PATH || 'data/visit.sqlite');
mkdirSync(dirname(file), { recursive: true });

export const db = new DatabaseSync(file);
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin','admin')),
  active INTEGER NOT NULL DEFAULT 1,
  setup_token TEXT UNIQUE,
  setup_expires INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  display_name TEXT,
  group_name TEXT,
  chapter TEXT,
  business_name TEXT,
  category TEXT,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  website TEXT,
  address TEXT,
  socials TEXT NOT NULL DEFAULT '{}',
  about TEXT,
  asks TEXT,
  gives TEXT,
  photo TEXT,
  logo TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  qr_generated_at TEXT,
  created_by INTEGER REFERENCES admins(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Old slugs of people whose QR codes were already out in the world. Permanent.
CREATE TABLE IF NOT EXISTS slug_redirects (
  old_slug TEXT PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_people (
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, person_id)
);
`);

// Databases created before asks/gives existed get the columns added once.
const cols = new Set(db.prepare("SELECT name FROM pragma_table_info('people')").all().map((r: any) => r.name));
for (const c of ['asks', 'gives']) if (!cols.has(c)) db.exec(`ALTER TABLE people ADD COLUMN ${c} TEXT`);

export const PERSON_FIELDS = [
  'name', 'display_name', 'group_name', 'chapter', 'business_name', 'category', 'phone',
  'whatsapp', 'email', 'website', 'address', 'about', 'asks', 'gives', 'photo', 'logo', 'status',
] as const;

export const SOCIALS = ['linkedin', 'instagram', 'facebook', 'x', 'youtube'] as const;

export type Row = Record<string, any>;

export function rowToPerson(r: Row | undefined) {
  if (!r) return r;
  return { ...r, socials: JSON.parse(r.socials || '{}') };
}

/** Transaction helper: node:sqlite has no db.transaction(). */
export function tx<T>(fn: () => T): T {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
