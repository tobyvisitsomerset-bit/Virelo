import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db } from './client.js';

// Resolves to server/migrations from either src/db (dev, via tsx) or
// dist/db (prod, after tsc) — both sit one level under server/, so the same
// relative path works in both places.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.join(__dirname, '..', '..', 'migrations');

export async function runMigrations(): Promise<void> {
  await migrate(db, { migrationsFolder });
}
