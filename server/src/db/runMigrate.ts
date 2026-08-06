import '../loadEnv.js';
import { runMigrations } from './migrate.js';
import { pool } from './client.js';

runMigrations()
  .then(() => {
    console.log('Migrations applied.');
    return pool.end();
  })
  .catch((err) => {
    console.error('Migration failed', err);
    process.exit(1);
  });
