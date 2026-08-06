import { and, eq } from 'drizzle-orm';
import { db, type Executor } from '../db/client.js';
import { invitations, tenants, users } from '../db/schema.js';
import { generateToken, hashToken } from '../utils/tokens.js';
import { hashPassword } from '../utils/password.js';
import { logActivity } from './activityLogService.js';
import { onboardingProgress } from '../db/schema.js';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// users.email is globally unique (one identity per platform, not scoped to
// a tenant — see db/schema.ts). Thrown instead of letting the insert hit
// the DB constraint directly, so callers get a clear, catchable error
// instead of a raw Postgres unique-violation exception.
export class EmailInUseError extends Error {
  constructor(public readonly email: string) {
    super(`An account with the email ${email} already exists`);
    this.name = 'EmailInUseError';
  }
}

export type NewUserInvitationParams = {
  tenantId: string;
  email: string;
  name: string;
  role: 'tenant_admin' | 'tenant_user';
  invitedBy: string | null;
};

// Creates the invited user row (no password yet) and its invitation
// together — reused both when a Platform Owner approves an access request
// (creates the first Tenant Admin) and when a Tenant Admin invites a
// Tenant User. `executor` is `db` or an open transaction, so callers that
// need this alongside other inserts (e.g. tenant creation) stay atomic.
export async function createUserInvitation(executor: Executor, params: NewUserInvitationParams) {
  const normalizedEmail = params.email.trim().toLowerCase();

  const [existing] = await executor.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail));
  if (existing) throw new EmailInUseError(normalizedEmail);

  const [user] = await executor
    .insert(users)
    .values({
      tenantId: params.tenantId,
      email: normalizedEmail,
      name: params.name,
      role: params.role,
      status: 'invited',
    })
    .returning();

  const { raw, hash } = generateToken();
  const [invitation] = await executor
    .insert(invitations)
    .values({
      tenantId: params.tenantId,
      email: normalizedEmail,
      name: params.name,
      role: params.role,
      tokenHash: hash,
      invitedBy: params.invitedBy,
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    })
    .returning();

  return { user, invitation, rawToken: raw };
}

export type InvitationPreview = {
  email: string;
  name: string | null;
  role: string;
  tenantName: string;
};

export async function verifyInvitation(rawToken: string): Promise<InvitationPreview | null> {
  const hash = hashToken(rawToken);
  const [row] = await db
    .select({
      email: invitations.email,
      name: invitations.name,
      role: invitations.role,
      status: invitations.status,
      expiresAt: invitations.expiresAt,
      tenantName: tenants.name,
    })
    .from(invitations)
    .innerJoin(tenants, eq(invitations.tenantId, tenants.id))
    .where(eq(invitations.tokenHash, hash));

  if (!row || row.status !== 'pending' || row.expiresAt < new Date()) return null;
  return { email: row.email, name: row.name, role: row.role, tenantName: row.tenantName };
}

export async function acceptInvitation(rawToken: string, password: string) {
  const hash = hashToken(rawToken);

  return db.transaction(async (tx) => {
    const [invitation] = await tx
      .select()
      .from(invitations)
      .where(eq(invitations.tokenHash, hash));

    if (!invitation || invitation.status !== 'pending' || invitation.expiresAt < new Date()) {
      return null;
    }

    // Atomic claim — a second concurrent accept on the same token affects
    // zero rows here and falls through to the same "invalid" result.
    const claimed = await tx
      .update(invitations)
      .set({ status: 'accepted', acceptedAt: new Date() })
      .where(and(eq(invitations.id, invitation.id), eq(invitations.status, 'pending')))
      .returning();
    if (claimed.length === 0) return null;

    const [user] = await tx
      .update(users)
      .set({ passwordHash: hashPassword(password), status: 'active' })
      .where(and(eq(users.email, invitation.email), eq(users.tenantId, invitation.tenantId)))
      .returning();
    if (!user) return null;

    const [tenant] = await tx.select().from(tenants).where(eq(tenants.id, invitation.tenantId));

    if (tenant?.status === 'pending_setup') {
      await tx.update(tenants).set({ status: 'active', updatedAt: new Date() }).where(eq(tenants.id, tenant.id));
      await tx
        .update(onboardingProgress)
        .set({ adminActivatedAt: new Date(), updatedAt: new Date() })
        .where(eq(onboardingProgress.tenantId, tenant.id));
    }

    await logActivity(
      {
        tenantId: invitation.tenantId,
        actorUserId: user.id,
        actorRole: user.role,
        action: 'user.activated',
        entityType: 'user',
        entityId: user.id,
      },
      tx
    );

    return { user, tenant };
  });
}
