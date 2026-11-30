// Loads ../.env (your computer) or, when that file is absent, ../.env.production (the VPS).
// Import this first so the values are set before any other module reads them.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

for (const name of ['.env', '.env.production']) {
  const file = resolve(import.meta.dirname, '..', name);
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}
