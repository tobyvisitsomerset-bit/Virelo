import { and, asc, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { crmContacts, crmActivities, crmTasks, crmInvoices } from '../db/schema.js';

export type ContactFilters = {
  search?: string;
  membershipStatus?: string;
  tierId?: string;
  renewalStatus?: 'overdue' | 'upcoming'; // upcoming = within 30 days
  renewalMonth?: string; // 'YYYY-MM'
};

export async function listContacts(tenantId: string, filters: ContactFilters = {}) {
  const conditions = [eq(crmContacts.tenantId, tenantId)];

  if (filters.search) {
    const term = `%${filters.search}%`;
    conditions.push(or(ilike(crmContacts.businessName, term), ilike(crmContacts.contactName, term), ilike(crmContacts.email, term))!);
  }
  if (filters.membershipStatus) {
    conditions.push(eq(crmContacts.membershipStatus, filters.membershipStatus as (typeof crmContacts.$inferSelect)['membershipStatus']));
  }
  if (filters.tierId) conditions.push(eq(crmContacts.tierId, filters.tierId));
  if (filters.renewalStatus === 'overdue') {
    conditions.push(sql`${crmContacts.renewalDate} < CURRENT_DATE`);
  } else if (filters.renewalStatus === 'upcoming') {
    conditions.push(gte(crmContacts.renewalDate, sql`CURRENT_DATE`));
    conditions.push(lte(crmContacts.renewalDate, sql`CURRENT_DATE + INTERVAL '30 days'`));
  }
  if (filters.renewalMonth) {
    conditions.push(sql`to_char(${crmContacts.renewalDate}, 'YYYY-MM') = ${filters.renewalMonth}`);
  }

  return db
    .select()
    .from(crmContacts)
    .where(and(...conditions))
    .orderBy(asc(crmContacts.businessName));
}

export async function getContact(tenantId: string, contactId: string) {
  const [contact] = await db.select().from(crmContacts).where(and(eq(crmContacts.tenantId, tenantId), eq(crmContacts.id, contactId)));
  if (!contact) return null;

  const [activities, tasks, invoices] = await Promise.all([
    db.select().from(crmActivities).where(eq(crmActivities.contactId, contactId)).orderBy(desc(crmActivities.activityDate)),
    db.select().from(crmTasks).where(eq(crmTasks.contactId, contactId)).orderBy(asc(crmTasks.dueDate)),
    db.select().from(crmInvoices).where(eq(crmInvoices.contactId, contactId)).orderBy(desc(crmInvoices.invoiceDate)),
  ]);

  return { ...contact, activities, tasks, invoices };
}

export type ContactInput = {
  businessName: string;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  address?: string | null;
  businessType?: string | null;
  tierId?: string | null;
  membershipStatus?: 'active' | 'pending' | 'expired' | 'cancelled';
  renewalDate?: string | null;
  joinDate?: string | null;
  notes?: string | null;
  tags?: string | null;
  assignedTeamMember?: string | null;
  socialFacebook?: string | null;
  socialInstagram?: string | null;
  socialTwitter?: string | null;
  socialLinkedin?: string | null;
};

export async function createContact(tenantId: string, input: ContactInput) {
  const [row] = await db
    .insert(crmContacts)
    .values({ tenantId, ...input, updatedAt: new Date() })
    .returning();
  return row;
}

export async function updateContact(tenantId: string, contactId: string, input: Partial<ContactInput>) {
  const [row] = await db
    .update(crmContacts)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(crmContacts.tenantId, tenantId), eq(crmContacts.id, contactId)))
    .returning();
  return row ?? null;
}

export async function deleteContact(tenantId: string, contactId: string) {
  await db.delete(crmContacts).where(and(eq(crmContacts.tenantId, tenantId), eq(crmContacts.id, contactId)));
}
