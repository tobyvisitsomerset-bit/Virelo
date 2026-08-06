import { and, desc, eq } from 'drizzle-orm';
import { db, type Executor } from '../db/client.js';
import { activityLogs } from '../db/schema.js';
import type { SafeUser } from './userService.js';

export type LogInput = {
  tenantId?: string | null;
  actorUserId?: string | null;
  actorRole: SafeUser['role'];
  supportSessionId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
};

// The single write path for both normal and Support Mode actions (see
// db/schema.ts activity_logs) — call this from services, not routes, so no
// endpoint can ship without an audit trail. Takes an optional executor so a
// caller already inside a transaction (e.g. tenant creation) can log as
// part of that same transaction, rather than a separate connection racing
// to see rows the open transaction hasn't committed yet.
export async function logActivity(input: LogInput, executor: Executor = db): Promise<void> {
  await executor.insert(activityLogs).values({
    tenantId: input.tenantId ?? null,
    actorUserId: input.actorUserId ?? null,
    actorRole: input.actorRole,
    supportSessionId: input.supportSessionId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    metadata: input.metadata ?? {},
    ipAddress: input.ipAddress,
  });
}

export async function listActivityForTenant(tenantId: string, limit = 50, offset = 0) {
  return db
    .select()
    .from(activityLogs)
    .where(eq(activityLogs.tenantId, tenantId))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function listAllActivity(limit = 50, offset = 0) {
  return db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(limit).offset(offset);
}

// `tenantId` is optional so the platform-admin view (any session, any
// tenant) and the tenant-facing "Support History" view (this tenant's
// sessions only) share one implementation — but when a tenant calls this,
// it must always pass its own tenantId so the filter happens in the query
// itself rather than a caller fetching everything and filtering after.
export async function listSupportSessionActivity(supportSessionId: string, tenantId?: string) {
  const conditions = [eq(activityLogs.supportSessionId, supportSessionId)];
  if (tenantId) conditions.push(eq(activityLogs.tenantId, tenantId));
  return db
    .select()
    .from(activityLogs)
    .where(and(...conditions))
    .orderBy(desc(activityLogs.createdAt));
}
