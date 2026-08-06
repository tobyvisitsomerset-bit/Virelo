import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { users } from '../db/schema.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export type SafeUser = Omit<typeof users.$inferSelect, 'passwordHash'>;

function toSafeUser(row: typeof users.$inferSelect | undefined): SafeUser | null {
  if (!row) return null;
  const { passwordHash: _passwordHash, ...safe } = row;
  return safe;
}

export async function countPlatformOwners(): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.role, 'platform_owner'));
  return row?.count ?? 0;
}

export async function getUserById(id: string): Promise<SafeUser | null> {
  const [row] = await db.select().from(users).where(eq(users.id, id));
  return toSafeUser(row);
}

export async function getUserByEmail(email: string): Promise<SafeUser | null> {
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()));
  return toSafeUser(row);
}

export async function verifyCredentials(email: string, password: string): Promise<SafeUser | null> {
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.email, String(email || '').trim().toLowerCase()));
  if (!row) return null;
  if (row.status !== 'active') return null;
  if (!verifyPassword(password, row.passwordHash)) return null;
  return toSafeUser(row);
}

export async function updateLastLogin(id: string): Promise<void> {
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, id));
}

export async function listUsersByTenant(tenantId: string): Promise<SafeUser[]> {
  const rows = await db.select().from(users).where(eq(users.tenantId, tenantId)).orderBy(desc(users.createdAt));
  return rows.map((row) => toSafeUser(row)!);
}

export async function countUsersByTenant(tenantId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.tenantId, tenantId));
  return row?.count ?? 0;
}

export async function createPlatformOwner(email: string, name: string, password: string): Promise<SafeUser> {
  const [row] = await db
    .insert(users)
    .values({
      email: email.trim().toLowerCase(),
      name,
      passwordHash: hashPassword(password),
      role: 'platform_owner',
      tenantId: null,
      status: 'active',
    })
    .returning();
  return toSafeUser(row)!;
}
