import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { accessRequests, onboardingProgress, tenants } from '../db/schema.js';
import { ensureUniqueSlug } from '../utils/slug.js';
import { createUserInvitation } from './invitationService.js';
import { logActivity } from './activityLogService.js';

export async function listTenants() {
  return db.select().from(tenants).orderBy(desc(tenants.createdAt));
}

export async function getTenantById(id: string) {
  const [row] = await db.select().from(tenants).where(eq(tenants.id, id));
  return row ?? null;
}

export type TenantProfileUpdate = {
  name?: string;
  industry?: string | null;
  website?: string | null;
  employeeCount?: string | null;
};

export async function updateTenantProfile(tenantId: string, update: TenantProfileUpdate) {
  const [row] = await db
    .update(tenants)
    .set({ ...update, updatedAt: new Date() })
    .where(eq(tenants.id, tenantId))
    .returning();
  return row ?? null;
}

// Hard delete — every tenant-scoped table (users, invitations,
// integrations, tenant_modules, tenant_subscriptions, onboarding_progress,
// support_sessions, activity_logs) has an ON DELETE CASCADE FK to
// tenants.id (see db/schema.ts), so removing the tenant row removes all of
// it in one statement. The originating access_requests row is kept
// (createdTenantId just goes null via ON DELETE SET NULL) so the request
// history survives even after the tenant it produced is deleted — useful
// since deleting a tenant is exactly how you free up its slug/user emails
// to submit and approve a fresh request for the same business again.
export async function deleteTenant(tenantId: string): Promise<boolean> {
  const [row] = await db.delete(tenants).where(eq(tenants.id, tenantId)).returning();
  return Boolean(row);
}

// The core of the approval flow: turns a pending access request into a
// tenant, its first Tenant Admin (invited, not yet activated), and an
// onboarding_progress row — all in one transaction so a partial failure
// can never leave an access request "approved" without a working tenant.
export async function createTenantFromAccessRequest(accessRequestId: string, platformOwnerId: string) {
  return db.transaction(async (tx) => {
    const [request] = await tx.select().from(accessRequests).where(eq(accessRequests.id, accessRequestId));
    if (!request || request.status !== 'pending') return null;

    const slug = await ensureUniqueSlug(request.companyName);

    const [tenant] = await tx
      .insert(tenants)
      .values({
        name: request.companyName,
        slug,
        industry: request.industry,
        website: request.website,
        employeeCount: request.employeeCount,
        accessRequestId: request.id,
      })
      .returning();

    await tx.insert(onboardingProgress).values({ tenantId: tenant.id });

    const { user, invitation, rawToken } = await createUserInvitation(tx, {
      tenantId: tenant.id,
      email: request.email,
      name: request.contactName,
      role: 'tenant_admin',
      invitedBy: platformOwnerId,
    });

    await tx
      .update(accessRequests)
      .set({ status: 'approved', reviewedBy: platformOwnerId, reviewedAt: new Date(), createdTenantId: tenant.id })
      .where(eq(accessRequests.id, request.id));

    await logActivity(
      {
        tenantId: tenant.id,
        actorUserId: platformOwnerId,
        actorRole: 'platform_owner',
        action: 'tenant.created',
        entityType: 'tenant',
        entityId: tenant.id,
        metadata: { accessRequestId: request.id },
      },
      tx
    );

    return { tenant, user, invitation, rawToken };
  });
}
