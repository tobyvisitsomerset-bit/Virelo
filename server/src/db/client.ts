import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { config } from '../config.js';
import * as schema from './schema.js';

export const pool = new Pool({ connectionString: config.databaseUrl });
export const db = drizzle(pool, { schema });

// Accepts either `db` or an open `db.transaction(async (tx) => ...)` — a
// transaction's type is identical to `db`'s except it lacks `$client`, so
// this is the common shape both satisfy for select/insert/update/delete.
// Services that need to participate in a caller's transaction (rather than
// always writing through their own separate connection) take this type.
export type Executor = Omit<typeof db, '$client'>;
