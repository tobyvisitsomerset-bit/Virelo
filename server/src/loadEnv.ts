import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// Must be the first import in any entrypoint (index.ts, seed.ts, ...) — ESM
// evaluates sibling imports in listed order, so importing this file first
// guarantees process.env is populated before any other module (e.g.
// config.ts) reads it at its own top level. Loading by explicit path rather
// than the bare `dotenv/config` import avoids depending on the process's
// cwd, which isn't reliably `server/` depending on how it was launched.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });
