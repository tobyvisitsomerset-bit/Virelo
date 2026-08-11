import { and, desc, eq, gte, inArray, isNotNull, lte, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { crmContacts, crmInvoices, crmInvoicePayments, websiteAudits } from '../db/schema.js';
import { listIntegrationsForTenant } from './integrationService.js';

// A summary layer over CRM/Website Audits/Integrations — deliberately
// lightweight, separate queries rather than importing each module's own
// dashboard route, since Reporting is meant to give a cross-module
// headline view (with links out to each module's real dashboard for
// detail), not duplicate them. A module that isn't installed for this
// tenant just has zero rows, so its section naturally comes back
// zero/empty — the client decides what to render via useModuleEnabled,
// same as the CRM-contact picker on the audit-run form.

async function getCrmSummary(tenantId: string) {
  const [statusCounts, [renewalCountRow], outstandingInvoices] = await Promise.all([
    db.select({ status: crmContacts.membershipStatus, count: sql<number>`count(*)` }).from(crmContacts).where(eq(crmContacts.tenantId, tenantId)).groupBy(crmContacts.membershipStatus),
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

  return {
    contactCounts: Object.fromEntries(statusCounts.map((r) => [r.status, Number(r.count)])),
    activeContacts: Number(statusCounts.find((r) => r.status === 'active')?.count ?? 0),
    renewalsDueCount: Number(renewalCountRow.count),
    outstandingInvoiceCount: outstandingInvoices.length,
    totalOutstandingCents,
    overdueInvoiceCount: outstandingInvoices.filter((i) => i.status === 'overdue').length,
  };
}

async function getAuditsSummary(tenantId: string) {
  const audits = await db
    .select({ websiteUrl: websiteAudits.websiteUrl, overallScore: websiteAudits.overallScore, criticalIssueCount: websiteAudits.criticalIssueCount, createdAt: websiteAudits.createdAt })
    .from(websiteAudits)
    .where(and(eq(websiteAudits.tenantId, tenantId), eq(websiteAudits.status, 'completed')))
    .orderBy(desc(websiteAudits.createdAt));

  // Latest audit per distinct URL — audits is already ordered newest-first,
  // so the first occurrence of each URL is its latest snapshot.
  const latestByUrl = new Map<string, (typeof audits)[number]>();
  const runsByUrl = new Map<string, number>();
  for (const audit of audits) {
    if (!latestByUrl.has(audit.websiteUrl)) latestByUrl.set(audit.websiteUrl, audit);
    runsByUrl.set(audit.websiteUrl, (runsByUrl.get(audit.websiteUrl) ?? 0) + 1);
  }
  const latestSnapshots = [...latestByUrl.values()];

  const scores = latestSnapshots.map((a) => a.overallScore).filter((s): s is number => s !== null);
  const averageScore = scores.length > 0 ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length) : null;
  const sitesWithCriticalIssues = latestSnapshots.filter((a) => a.criticalIssueCount > 0).length;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const auditsLast30Days = audits.filter((a) => a.createdAt >= thirtyDaysAgo).length;

  // Score history for the most-audited URL — the one genuinely new
  // "reporting over time" view, since websiteAudits already retains full
  // history but nothing currently charts it.
  let mostAuditedUrl: string | null = null;
  let maxRuns = 0;
  for (const [url, runs] of runsByUrl.entries()) {
    if (runs > maxRuns) {
      maxRuns = runs;
      mostAuditedUrl = url;
    }
  }
  const scoreHistory =
    mostAuditedUrl && maxRuns > 1
      ? audits
          .filter((a) => a.websiteUrl === mostAuditedUrl)
          .map((a) => ({ createdAt: a.createdAt, overallScore: a.overallScore }))
          .reverse()
      : [];

  return {
    siteCount: latestSnapshots.length,
    averageScore,
    sitesWithCriticalIssues,
    auditsLast30Days,
    scoreHistoryUrl: maxRuns > 1 ? mostAuditedUrl : null,
    scoreHistory,
  };
}

async function getIntegrationsSummary(tenantId: string) {
  const all = await listIntegrationsForTenant(tenantId);
  const connected = all.filter((i) => i.status === 'connected');
  return {
    connectedCount: connected.length,
    catalogCount: all.length,
    connected: connected.map((i) => ({ provider: i.provider, name: i.name, iconSlug: i.iconSlug, lastSyncedAt: i.lastSyncedAt, lastMetrics: i.lastMetrics })),
  };
}

export async function getReportingSummary(tenantId: string) {
  const [crm, audits, integrations] = await Promise.all([getCrmSummary(tenantId), getAuditsSummary(tenantId), getIntegrationsSummary(tenantId)]);
  return { crm, audits, integrations };
}
