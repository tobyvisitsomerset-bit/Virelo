import { and, desc, eq, lt, sql } from 'drizzle-orm';
import { db, type Executor } from '../db/client.js';
import { crmInvoices, crmInvoiceItems, crmInvoicePayments, crmContacts, crmTiers } from '../db/schema.js';
import { nextInvoiceNumber } from './crmSettingsService.js';

export type InvoiceItemInput = {
  description: string;
  quantity?: number;
  unitPriceCents: number;
  vatRate?: number;
  sortOrder?: number;
};

// Line-item totals computed here (not stored per-item), then summed into
// the invoice header's subtotal/vat/total — same denormalized-header
// pattern as the Toolkit, so a full read doesn't need to re-derive totals
// from items every time.
function computeTotals(items: InvoiceItemInput[]) {
  let subtotalCents = 0;
  let vatCents = 0;
  for (const item of items) {
    const quantity = item.quantity ?? 1;
    const vatRate = item.vatRate ?? 20;
    const lineSubtotal = Math.round(quantity * item.unitPriceCents);
    const lineVat = Math.round(lineSubtotal * (vatRate / 100));
    subtotalCents += lineSubtotal;
    vatCents += lineVat;
  }
  return { subtotalCents, vatCents, totalCents: subtotalCents + vatCents };
}

export type InvoiceFilters = { status?: string; contactId?: string };

export async function listInvoices(tenantId: string, filters: InvoiceFilters = {}) {
  const conditions = [eq(crmInvoices.tenantId, tenantId)];
  if (filters.status) conditions.push(eq(crmInvoices.status, filters.status as (typeof crmInvoices.$inferSelect)['status']));
  if (filters.contactId) conditions.push(eq(crmInvoices.contactId, filters.contactId));
  return db
    .select()
    .from(crmInvoices)
    .where(and(...conditions))
    .orderBy(desc(crmInvoices.invoiceDate));
}

export async function getInvoice(tenantId: string, invoiceId: string) {
  const [invoice] = await db.select().from(crmInvoices).where(and(eq(crmInvoices.tenantId, tenantId), eq(crmInvoices.id, invoiceId)));
  if (!invoice) return null;

  const [items, payments, [contact]] = await Promise.all([
    db.select().from(crmInvoiceItems).where(eq(crmInvoiceItems.invoiceId, invoiceId)).orderBy(crmInvoiceItems.sortOrder),
    db.select().from(crmInvoicePayments).where(eq(crmInvoicePayments.invoiceId, invoiceId)).orderBy(desc(crmInvoicePayments.paymentDate)),
    db.select().from(crmContacts).where(eq(crmContacts.id, invoice.contactId)),
  ]);

  const amountPaidCents = payments.reduce((sum, p) => sum + p.amountCents, 0);
  return { ...invoice, items, payments, contact, amountPaidCents, amountDueCents: invoice.totalCents - amountPaidCents };
}

export type InvoiceInput = {
  contactId: string;
  invoiceDate: string;
  dueDate?: string | null;
  paymentTerms?: string | null;
  notes?: string | null;
  poNumber?: string | null;
  reference?: string | null;
  items: InvoiceItemInput[];
};

export async function createInvoice(tenantId: string, input: InvoiceInput) {
  const totals = computeTotals(input.items);

  return db.transaction(async (tx) => {
    const invoiceNumber = await nextInvoiceNumber(tenantId, tx as Executor);
    const [invoice] = await tx
      .insert(crmInvoices)
      .values({
        tenantId,
        invoiceNumber,
        contactId: input.contactId,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        paymentTerms: input.paymentTerms,
        notes: input.notes,
        poNumber: input.poNumber,
        reference: input.reference,
        status: 'draft',
        ...totals,
        updatedAt: new Date(),
      })
      .returning();

    if (input.items.length > 0) {
      await tx.insert(crmInvoiceItems).values(
        input.items.map((item, i) => ({
          invoiceId: invoice.id,
          description: item.description,
          quantity: String(item.quantity ?? 1),
          unitPriceCents: item.unitPriceCents,
          vatRate: String(item.vatRate ?? 20),
          sortOrder: item.sortOrder ?? i,
        }))
      );
    }

    return invoice;
  });
}

export type InvoiceUpdateInput = Partial<Omit<InvoiceInput, 'items'>> & {
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  items?: InvoiceItemInput[];
};

export async function updateInvoice(tenantId: string, invoiceId: string, input: InvoiceUpdateInput) {
  return db.transaction(async (tx) => {
    const { items, ...fields } = input;
    const totals = items ? computeTotals(items) : {};

    const [invoice] = await tx
      .update(crmInvoices)
      .set({ ...fields, ...totals, updatedAt: new Date() })
      .where(and(eq(crmInvoices.tenantId, tenantId), eq(crmInvoices.id, invoiceId)))
      .returning();
    if (!invoice) return null;

    if (items) {
      await tx.delete(crmInvoiceItems).where(eq(crmInvoiceItems.invoiceId, invoiceId));
      if (items.length > 0) {
        await tx.insert(crmInvoiceItems).values(
          items.map((item, i) => ({
            invoiceId,
            description: item.description,
            quantity: String(item.quantity ?? 1),
            unitPriceCents: item.unitPriceCents,
            vatRate: String(item.vatRate ?? 20),
            sortOrder: item.sortOrder ?? i,
          }))
        );
      }
    }

    return invoice;
  });
}

export async function deleteInvoice(tenantId: string, invoiceId: string) {
  await db.delete(crmInvoices).where(and(eq(crmInvoices.tenantId, tenantId), eq(crmInvoices.id, invoiceId)));
}

// Records a payment and auto-flips draft/sent/overdue invoices to `paid`
// once the running total covers the invoice — same auto-transition as the
// Toolkit. Never resurrects a cancelled invoice.
export async function addPayment(tenantId: string, invoiceId: string, input: { paymentDate: string; amountCents: number; note?: string | null }) {
  return db.transaction(async (tx) => {
    const [invoice] = await tx.select().from(crmInvoices).where(and(eq(crmInvoices.tenantId, tenantId), eq(crmInvoices.id, invoiceId)));
    if (!invoice) return null;

    await tx.insert(crmInvoicePayments).values({ invoiceId, ...input });

    const [{ total }] = await tx
      .select({ total: sql<string>`COALESCE(SUM(${crmInvoicePayments.amountCents}), 0)` })
      .from(crmInvoicePayments)
      .where(eq(crmInvoicePayments.invoiceId, invoiceId));

    if (Number(total) >= invoice.totalCents && invoice.status !== 'cancelled' && invoice.status !== 'paid') {
      await tx.update(crmInvoices).set({ status: 'paid', updatedAt: new Date() }).where(eq(crmInvoices.id, invoiceId));
    }

    return getInvoice(tenantId, invoiceId);
  });
}

export async function deletePayment(tenantId: string, invoiceId: string, paymentId: string) {
  const [invoice] = await db.select({ id: crmInvoices.id }).from(crmInvoices).where(and(eq(crmInvoices.tenantId, tenantId), eq(crmInvoices.id, invoiceId)));
  if (!invoice) return null;
  await db.delete(crmInvoicePayments).where(and(eq(crmInvoicePayments.id, paymentId), eq(crmInvoicePayments.invoiceId, invoiceId)));
  return getInvoice(tenantId, invoiceId);
}

// On-demand overdue check, no scheduler — same pattern as the rest of this
// codebase's "no cron yet" convention (see integrations/sync.ts). Called at
// the top of the CRM dashboard route.
export async function markOverdueInvoices(tenantId: string) {
  await db
    .update(crmInvoices)
    .set({ status: 'overdue', updatedAt: new Date() })
    .where(and(eq(crmInvoices.tenantId, tenantId), eq(crmInvoices.status, 'sent'), lt(crmInvoices.dueDate, sql`CURRENT_DATE`)));
}

// Pre-fills a single line item for the Renewals page's "Generate renewal
// invoice" quick action, from the contact's assigned tier's price.
export async function membershipFeePreview(tenantId: string, tierId: string) {
  const [tier] = await db.select().from(crmTiers).where(and(eq(crmTiers.tenantId, tenantId), eq(crmTiers.id, tierId)));
  if (!tier) return null;
  return {
    description: `${tier.name} membership (${tier.billingPeriod})`,
    unitPriceCents: tier.priceCents,
    vatRate: tier.vatExempt ? 0 : 20,
  };
}
