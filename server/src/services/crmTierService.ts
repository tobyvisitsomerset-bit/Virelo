import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { crmTiers, crmContacts } from '../db/schema.js';

export async function listTiers(tenantId: string) {
  return db.select().from(crmTiers).where(eq(crmTiers.tenantId, tenantId)).orderBy(crmTiers.sortOrder);
}

export type TierInput = {
  name: string;
  priceCents?: number;
  billingPeriod?: 'annual' | 'monthly' | 'one_off';
  vatExempt?: boolean;
  benefits?: string | null;
  active?: boolean;
  isDefault?: boolean;
  sortOrder?: number;
};

export async function createTier(tenantId: string, input: TierInput) {
  if (input.isDefault) await clearExistingDefault(tenantId);
  const [row] = await db
    .insert(crmTiers)
    .values({ tenantId, ...input, updatedAt: new Date() })
    .returning();
  return row;
}

export async function updateTier(tenantId: string, tierId: string, input: Partial<TierInput>) {
  if (input.isDefault) await clearExistingDefault(tenantId);
  const [row] = await db
    .update(crmTiers)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(crmTiers.tenantId, tenantId), eq(crmTiers.id, tierId)))
    .returning();
  return row ?? null;
}

async function clearExistingDefault(tenantId: string) {
  await db.update(crmTiers).set({ isDefault: false }).where(and(eq(crmTiers.tenantId, tenantId), eq(crmTiers.isDefault, true)));
}

// Refuses to delete a tier that a contact still references, rather than
// silently nulling it out from under an active contact record — the caller
// surfaces this as a 409 with a clear message instead.
export async function deleteTier(tenantId: string, tierId: string): Promise<{ ok: true } | { ok: false; reason: 'in_use' }> {
  const [inUse] = await db
    .select({ id: crmContacts.id })
    .from(crmContacts)
    .where(and(eq(crmContacts.tenantId, tenantId), eq(crmContacts.tierId, tierId)))
    .limit(1);
  if (inUse) return { ok: false, reason: 'in_use' };

  await db.delete(crmTiers).where(and(eq(crmTiers.tenantId, tenantId), eq(crmTiers.id, tierId)));
  return { ok: true };
}
