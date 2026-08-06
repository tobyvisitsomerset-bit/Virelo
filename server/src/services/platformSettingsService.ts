import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { platformSettings } from '../db/schema.js';

let cachedSessionSecret: string | null = null;

// Generated once and persisted (mirrors the Toolkit's getSessionSecret in
// db.js) so there's still no separate session store — just a signing key
// that survives redeploys. Re-reads after an insert race so two processes
// booting simultaneously converge on the same value.
export async function getSessionSecret(): Promise<string> {
  if (cachedSessionSecret) return cachedSessionSecret;

  const [existing] = await db.select().from(platformSettings).where(eq(platformSettings.key, 'session_secret'));
  if (existing?.value) {
    cachedSessionSecret = existing.value;
    return cachedSessionSecret;
  }

  const generated = crypto.randomBytes(32).toString('hex');
  await db.insert(platformSettings).values({ key: 'session_secret', value: generated }).onConflictDoNothing();

  const [row] = await db.select().from(platformSettings).where(eq(platformSettings.key, 'session_secret'));
  cachedSessionSecret = row!.value!;
  return cachedSessionSecret;
}
