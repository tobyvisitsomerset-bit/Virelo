import { and, asc, eq, gte, inArray, isNotNull, lt, lte, sql } from 'drizzle-orm';
import { asyncRouter } from '../../../utils/asyncRouter.js';
import { db } from '../../../db/client.js';
import { crmContacts, crmTasks, crmInvoices, crmInvoicePayments } from '../../../db/schema.js';
import { markOverdueInvoices } from '../../../services/crmInvoiceService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const tenantId = req.tenantId!;

  // On-demand check, no scheduler — see integrations/sync.ts for the same
  // established pattern. Piggybacked on every dashboard load, same as the
  // Toolkit this was ported from.
  await markOverdueInvoices(tenantId);

  const [statusCounts, upcomingRenewals, [renewalCountRow], [taskCountRow], upcomingTasksRaw, outstandingInvoices] = await Promise.all([
    db.select({ status: crmContacts.membershipStatus, count: sql<number>`count(*)` }).from(crmContacts).where(eq(crmContacts.tenantId, tenantId)).groupBy(crmContacts.membershipStatus),
    db
      .select()
      .from(crmContacts)
      .where(and(eq(crmContacts.tenantId, tenantId), isNotNull(crmContacts.renewalDate), gte(crmContacts.renewalDate, sql`CURRENT_DATE`)))
      .orderBy(asc(crmContacts.renewalDate))
      .limit(8),
    db
      .select({ count: sql<number>`count(*)` })
      .from(crmContacts)
      .where(
        and(
          eq(crmContacts.tenantId, tenantId),
          isNotNull(crmContacts.renewalDate),
          gte(crmContacts.renewalDate, sql`CURRENT_DATE`),
          lte(crmContacts.renewalDate, sql`CURRENT_DATE + INTERVAL '30 days'`)
        )
      ),
    db
      .select({ count: sql<number>`count(*)` })
      .from(crmTasks)
      .where(and(eq(crmTasks.tenantId, tenantId), sql`${crmTasks.status} != 'done'`, isNotNull(crmTasks.dueDate), lt(crmTasks.dueDate, sql`CURRENT_DATE`))),
    db
      .select({ task: crmTasks, contactName: crmContacts.businessName })
      .from(crmTasks)
      .leftJoin(crmContacts, eq(crmTasks.contactId, crmContacts.id))
      .where(
        and(
          eq(crmTasks.tenantId, tenantId),
          sql`${crmTasks.status} != 'done'`,
          isNotNull(crmTasks.dueDate),
          lte(crmTasks.dueDate, sql`CURRENT_DATE + INTERVAL '14 days'`)
        )
      )
      .orderBy(asc(crmTasks.dueDate))
      .limit(8),
    db
      .select({ id: crmInvoices.id, totalCents: crmInvoices.totalCents, status: crmInvoices.status })
      .from(crmInvoices)
      .where(and(eq(crmInvoices.tenantId, tenantId), inArray(crmInvoices.status, ['sent', 'overdue']))),
  ]);

  const invoiceIds = outstandingInvoices.map((i) => i.id);
  const payments = invoiceIds.length > 0
    ? await db.select({ invoiceId: crmInvoicePayments.invoiceId, amountCents: crmInvoicePayments.amountCents }).from(crmInvoicePayments).where(inArray(crmInvoicePayments.invoiceId, invoiceIds))
    : [];
  const paidByInvoice = new Map<string, number>();
  for (const p of payments) paidByInvoice.set(p.invoiceId, (paidByInvoice.get(p.invoiceId) ?? 0) + p.amountCents);

  const totalOutstandingCents = outstandingInvoices.reduce((sum, inv) => sum + (inv.totalCents - (paidByInvoice.get(inv.id) ?? 0)), 0);
  const overdueInvoiceCount = outstandingInvoices.filter((i) => i.status === 'overdue').length;

  res.json({
    contactCounts: Object.fromEntries(statusCounts.map((r) => [r.status, Number(r.count)])),
    pendingRenewalsCount: Number(renewalCountRow.count),
    upcomingRenewals,
    overdueTasksCount: Number(taskCountRow.count),
    upcomingTasks: upcomingTasksRaw.map((r) => ({ ...r.task, contactName: r.contactName })),
    invoices: {
      outstandingCount: outstandingInvoices.length,
      totalOutstandingCents,
      overdueCount: overdueInvoiceCount,
    },
  });
});

export default router;
