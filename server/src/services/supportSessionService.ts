import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { supportSessions, tenants, users } from '../db/schema.js';

const MAX_SESSION_MS = 4 * 60 * 60 * 1000; // 4 hours — defensive auto-expiry

export async function getActiveSessionForOwner(platformOwnerId: string) {
  const [row] = await db
    .select()
    .from(supportSessions)
    .where(and(eq(supportSessions.platformOwnerId, platformOwnerId), eq(supportSessions.status, 'active')));
  return row ?? null;
}

export async function getSessionById(id: string) {
  const [row] = await db.select().from(supportSessions).where(eq(supportSessions.id, id));
  return row ?? null;
}

export function isSessionExpired(session: typeof supportSessions.$inferSelect): boolean {
  return Date.now() - session.startedAt.getTime() > MAX_SESSION_MS;
}

export async function forceEndSession(id: string) {
  await db.update(supportSessions).set({ status: 'ended', endedAt: new Date() }).where(eq(supportSessions.id, id));
}

export async function enterSupportSession(platformOwnerId: string, tenantId: string, reason: string) {
  const existing = await getActiveSessionForOwner(platformOwnerId);
  if (existing) return null; // the partial unique index would reject this anyway; fail fast with a clear signal

  const [session] = await db
    .insert(supportSessions)
    .values({ platformOwnerId, tenantId, reason })
    .returning();
  return session;
}

export async function endSupportSession(sessionId: string, platformOwnerId: string) {
  const [session] = await db
    .update(supportSessions)
    .set({ status: 'ended', endedAt: new Date() })
    .where(and(eq(supportSessions.id, sessionId), eq(supportSessions.platformOwnerId, platformOwnerId), eq(supportSessions.status, 'active')))
    .returning();
  return session ?? null;
}

export async function listAllSupportSessions() {
  return db
    .select({
      id: supportSessions.id,
      reason: supportSessions.reason,
      status: supportSessions.status,
      startedAt: supportSessions.startedAt,
      endedAt: supportSessions.endedAt,
      tenantId: supportSessions.tenantId,
      tenantName: tenants.name,
      platformOwnerId: supportSessions.platformOwnerId,
      platformOwnerName: users.name,
    })
    .from(supportSessions)
    .innerJoin(tenants, eq(supportSessions.tenantId, tenants.id))
    .innerJoin(users, eq(supportSessions.platformOwnerId, users.id))
    .orderBy(desc(supportSessions.startedAt));
}

export async function listSupportSessionsForTenant(tenantId: string) {
  return db
    .select({
      id: supportSessions.id,
      reason: supportSessions.reason,
      status: supportSessions.status,
      startedAt: supportSessions.startedAt,
      endedAt: supportSessions.endedAt,
      platformOwnerName: users.name,
    })
    .from(supportSessions)
    .innerJoin(users, eq(supportSessions.platformOwnerId, users.id))
    .where(eq(supportSessions.tenantId, tenantId))
    .orderBy(desc(supportSessions.startedAt));
}
