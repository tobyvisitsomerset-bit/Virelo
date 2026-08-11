import { db } from '../db/client.js';
import { websiteAudits, auditCrawledPages, auditIssues, auditBrokenLinks } from '../db/schema.js';
import { and, eq } from 'drizzle-orm';
import { crawlWebsite } from './crawler.js';
import { analyzeAudit, issueCounts, catalogOrFallback } from './seoAnalysis.js';
import { calculateScores, issueSeverity, issueCategory } from './scoring.js';

// Orchestrates crawl → analyze → score → persist, synchronously within the
// request — no progress-polling infrastructure, matching the established
// "on-demand, no scheduler" convention already used for integration syncs
// (integrations/sync.ts). The crawl itself is capped (see crawler.ts) so a
// single request stays bounded.
const CORE_CHECKS_PER_PAGE = 8; // https, canonical, viewport, title, meta description, h1, content length, alt text

export type RunAuditInput = {
  websiteUrl: string;
  label?: string | null;
  contactId?: string | null;
  auditedBy: string | null;
};

export async function runAudit(tenantId: string, input: RunAuditInput) {
  const [audit] = await db
    .insert(websiteAudits)
    .values({
      tenantId,
      websiteUrl: input.websiteUrl,
      label: input.label ?? null,
      contactId: input.contactId ?? null,
      auditedBy: input.auditedBy,
      status: 'running',
    })
    .returning();

  try {
    const crawl = await crawlWebsite(input.websiteUrl);
    const rawIssues = analyzeAudit(crawl);
    const counts = issueCounts(rawIssues);
    const scores = calculateScores(counts);

    const crawledPages = crawl.pages.filter((p) => p.statusCode !== null && p.statusCode < 400);
    const criticalIssueCount = rawIssues.filter((i) => issueSeverity(i.type) === 'critical').length;
    const warningIssueCount = rawIssues.filter((i) => issueSeverity(i.type) === 'warning').length;
    const passedCheckCount = Math.max(0, crawledPages.length * CORE_CHECKS_PER_PAGE - rawIssues.length);

    await db.transaction(async (tx) => {
      await tx
        .update(websiteAudits)
        .set({
          status: 'completed',
          overallScore: scores.overallScore,
          technicalScore: scores.categoryScores.technical,
          metadataScore: scores.categoryScores.metadata,
          contentScore: scores.categoryScores.content,
          accessibilityScore: scores.categoryScores.accessibility,
          linkHealthScore: scores.categoryScores.link_health,
          pagesCrawled: crawl.pages.length,
          linksChecked: crawl.pages.length + crawl.externalLinksChecked,
          criticalIssueCount,
          warningIssueCount,
          passedCheckCount,
          brokenLinkCount: crawl.brokenLinks.length,
          completedAt: new Date(),
        })
        .where(eq(websiteAudits.id, audit.id));

      if (crawl.pages.length > 0) {
        await tx.insert(auditCrawledPages).values(crawl.pages.map((page) => ({ auditId: audit.id, ...page })));
      }

      if (rawIssues.length > 0) {
        await tx.insert(auditIssues).values(
          rawIssues.map((issue) => {
            const entry = catalogOrFallback(issue.type);
            return {
              auditId: audit.id,
              issueType: issue.type,
              category: issueCategory(issue.type) ?? 'other',
              severity: issueSeverity(issue.type),
              pageUrl: issue.pageUrl,
              description: issue.description,
              whyItMatters: entry.whyItMatters,
              recommendedFix: entry.recommendedFix,
              priority: entry.priority,
              difficulty: entry.difficulty,
              impact: entry.impact,
            };
          })
        );
      }

      if (crawl.brokenLinks.length > 0) {
        await tx.insert(auditBrokenLinks).values(
          crawl.brokenLinks.map((link) => ({
            auditId: audit.id,
            sourcePageUrl: link.sourcePageUrl,
            brokenUrl: link.brokenUrl,
            statusCode: link.statusCode,
            linkType: link.linkType,
            recommendedFix: link.linkType === 'internal' ? catalogOrFallback('broken_internal_link').recommendedFix : catalogOrFallback('broken_external_link').recommendedFix,
          }))
        );
      }
    });

    return getAudit(tenantId, audit.id);
  } catch (err) {
    await db
      .update(websiteAudits)
      .set({ status: 'failed', errorMessage: err instanceof Error ? err.message : 'Audit failed', completedAt: new Date() })
      .where(eq(websiteAudits.id, audit.id));
    return getAudit(tenantId, audit.id);
  }
}

export async function getAudit(tenantId: string, auditId: string) {
  const [audit] = await db.select().from(websiteAudits).where(and(eq(websiteAudits.tenantId, tenantId), eq(websiteAudits.id, auditId)));
  return audit ?? null;
}
