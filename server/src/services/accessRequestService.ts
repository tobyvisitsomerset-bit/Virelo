import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { accessRequests } from '../db/schema.js';
import { logActivity } from './activityLogService.js';

export type AccessRequestInput = {
  companyName: string;
  contactName: string;
  email: string;
  website?: string;
  phone?: string;
  industry?: string;
  employeeCount?: string;
  reason?: string;
};

export async function submitAccessRequest(input: AccessRequestInput) {
  const [row] = await db
    .insert(accessRequests)
    .values({
      companyName: input.companyName.trim(),
      contactName: input.contactName.trim(),
      email: input.email.trim().toLowerCase(),
      website: input.website?.trim() || null,
      phone: input.phone?.trim() || null,
      industry: input.industry?.trim() || null,
      employeeCount: input.employeeCount?.trim() || null,
      reason: input.reason?.trim() || null,
    })
    .returning();
  return row;
}

export async function listAccessRequests(status?: 'pending' | 'approved' | 'rejected') {
  if (status) {
    return db.select().from(accessRequests).where(eq(accessRequests.status, status)).orderBy(desc(accessRequests.createdAt));
  }
  return db.select().from(accessRequests).orderBy(desc(accessRequests.createdAt));
}

export async function getAccessRequestById(id: string) {
  const [row] = await db.select().from(accessRequests).where(eq(accessRequests.id, id));
  return row ?? null;
}

export async function rejectAccessRequest(id: string, platformOwnerId: string, rejectionReason?: string) {
  const [row] = await db
    .update(accessRequests)
    .set({ status: 'rejected', reviewedBy: platformOwnerId, reviewedAt: new Date(), rejectionReason: rejectionReason || null })
    .where(and(eq(accessRequests.id, id), eq(accessRequests.status, 'pending')))
    .returning();
  if (!row) return null;

  await logActivity({
    actorUserId: platformOwnerId,
    actorRole: 'platform_owner',
    action: 'access_request.rejected',
    entityType: 'access_request',
    entityId: id,
  });

  return row;
}
