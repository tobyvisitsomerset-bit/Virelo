import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { websiteAudits, auditCrawledPages, auditIssues, auditBrokenLinks, crmContacts, users } from '../db/schema.js';
import { runAudit as runAuditInternal, type RunAuditInput } from '../audits/runner.js';

export async function listAudits(tenantId: string, filters: { contactId?: string; websiteUrl?: string } = {}) {
  const conditions = [eq(websiteAudits.tenantId, tenantId)];
  if (filters.contactId) conditions.push(eq(websiteAudits.contactId, filters.contactId));
  if (filters.websiteUrl) conditions.push(eq(websiteAudits.websiteUrl, filters.websiteUrl));
  return db
    .select()
    .from(websiteAudits)
    .where(and(...conditions))
    .orderBy(desc(websiteAudits.createdAt));
}

export async function getAuditDetail(tenantId: string, auditId: string) {
  const [audit] = await db.select().from(websiteAudits).where(and(eq(websiteAudits.tenantId, tenantId), eq(websiteAudits.id, auditId)));
  if (!audit) return null;

  const [pages, issues, brokenLinks, contact, auditor, previousAudits] = await Promise.all([
    db.select().from(auditCrawledPages).where(eq(auditCrawledPages.auditId, auditId)),
    db.select().from(auditIssues).where(eq(auditIssues.auditId, auditId)),
    db.select().from(auditBrokenLinks).where(eq(auditBrokenLinks.auditId, auditId)),
    audit.contactId ? db.select().from(crmContacts).where(eq(crmContacts.id, audit.contactId)).then((r) => r[0] ?? null) : null,
    audit.auditedBy ? db.select().from(users).where(eq(users.id, audit.auditedBy)).then((r) => r[0] ?? null) : null,
    db
      .select({ id: websiteAudits.id, overallScore: websiteAudits.overallScore, status: websiteAudits.status, createdAt: websiteAudits.createdAt })
      .from(websiteAudits)
      .where(and(eq(websiteAudits.tenantId, tenantId), eq(websiteAudits.websiteUrl, audit.websiteUrl)))
      .orderBy(desc(websiteAudits.createdAt)),
  ]);

  return {
    ...audit,
    pages,
    issues,
    brokenLinks,
    contact,
    auditedByName: auditor?.name ?? null,
    previousAudits: previousAudits.filter((a) => a.id !== auditId),
  };
}

export async function runAudit(tenantId: string, input: RunAuditInput) {
  return runAuditInternal(tenantId, input);
}

export async function deleteAudit(tenantId: string, auditId: string) {
  await db.delete(websiteAudits).where(and(eq(websiteAudits.tenantId, tenantId), eq(websiteAudits.id, auditId)));
}

export async function updateIssueStatus(tenantId: string, auditId: string, issueId: string, status: 'open' | 'fixed' | 'ignored') {
  const [audit] = await db.select({ id: websiteAudits.id }).from(websiteAudits).where(and(eq(websiteAudits.tenantId, tenantId), eq(websiteAudits.id, auditId)));
  if (!audit) return null;
  const [row] = await db.update(auditIssues).set({ status }).where(and(eq(auditIssues.id, issueId), eq(auditIssues.auditId, auditId))).returning();
  return row ?? null;
}
