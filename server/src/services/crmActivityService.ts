import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { crmActivities, crmContacts } from '../db/schema.js';

export type ActivityInput = {
  contactId: string;
  type: 'call' | 'email' | 'meeting' | 'note' | 'renewal_conversation' | 'invoice_follow_up' | 'general_update';
  activityDate: string;
  teamMember?: string | null;
  notes?: string | null;
  followUpDate?: string | null;
};

// Verifies the contact belongs to this tenant before inserting, since
// contactId alone doesn't carry tenant scope — the same check every mutating
// CRM child-record function below repeats.
async function assertContactInTenant(tenantId: string, contactId: string) {
  const [contact] = await db.select({ id: crmContacts.id }).from(crmContacts).where(and(eq(crmContacts.tenantId, tenantId), eq(crmContacts.id, contactId)));
  if (!contact) throw new Error('Contact not found');
}

export async function createActivity(tenantId: string, input: ActivityInput) {
  await assertContactInTenant(tenantId, input.contactId);
  const [row] = await db
    .insert(crmActivities)
    .values({ tenantId, ...input })
    .returning();
  return row;
}

export async function updateActivity(tenantId: string, activityId: string, input: Partial<Omit<ActivityInput, 'contactId'>>) {
  const [row] = await db
    .update(crmActivities)
    .set(input)
    .where(and(eq(crmActivities.tenantId, tenantId), eq(crmActivities.id, activityId)))
    .returning();
  return row ?? null;
}

export async function deleteActivity(tenantId: string, activityId: string) {
  await db.delete(crmActivities).where(and(eq(crmActivities.tenantId, tenantId), eq(crmActivities.id, activityId)));
}

export async function listActivitiesForContact(tenantId: string, contactId: string) {
  return db
    .select()
    .from(crmActivities)
    .where(and(eq(crmActivities.tenantId, tenantId), eq(crmActivities.contactId, contactId)))
    .orderBy(desc(crmActivities.activityDate));
}
