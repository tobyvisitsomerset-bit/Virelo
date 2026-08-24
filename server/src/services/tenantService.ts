import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { onboardingProgress, tenants, users } from '../db/schema.js';
import { ensureUniqueSlug } from '../utils/slug.js';
import { EmailInUseError } from './invitationService.js';
import { hashPassword } from '../utils/password.js';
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

export type SignUpInput = {
  companyName: string;
  contactName: string;
  email: string;
  password: string;
  industry?: string | null;
  website?: string | null;
  employeeCount?: string | null;
};

// Self-serve signup: creates the tenant, its founding Tenant Admin, and an
// onboarding_progress row in one transaction, all immediately active — no
// invitation round-trip and no Platform Owner review, unlike the old
// request-access flow this replaced. adminActivatedAt is stamped right away
// since the signing-up user sets their own password on the spot rather than
// accepting an emailed invite later.
export async function signUpTenant(input: SignUpInput) {
  const normalizedEmail = input.email.trim().toLowerCase();

  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail));
    if (existing) throw new EmailInUseError(normalizedEmail);

    const slug = await ensureUniqueSlug(input.companyName);

    const [tenant] = await tx
      .insert(tenants)
      .values({
        name: input.companyName.trim(),
        slug,
        industry: input.industry?.trim() || null,
        website: input.website?.trim() || null,
        employeeCount: input.employeeCount?.trim() || null,
        status: 'active',
      })
      .returning();

    const [user] = await tx
      .insert(users)
      .values({
        tenantId: tenant.id,
        email: normalizedEmail,
        name: input.contactName.trim(),
        role: 'tenant_admin',
        status: 'active',
        passwordHash: hashPassword(input.password),
      })
      .returning();

    await tx.insert(onboardingProgress).values({ tenantId: tenant.id, adminActivatedAt: new Date() });

    await logActivity(
      {
        tenantId: tenant.id,
        actorUserId: user.id,
        actorRole: 'tenant_admin',
        action: 'tenant.signed_up',
        entityType: 'tenant',
        entityId: tenant.id,
      },
      tx
    );

    return { tenant, user };
  });
}
