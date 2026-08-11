import type { CrawlResult } from './crawler.js';
import { ISSUE_CATALOG } from './issueCatalog.js';

// Ported from the Toolkit's seoAuditService.js — turns raw crawl facts
// into a flat list of issue occurrences. Fully generic: reads only
// page.title/h1/wordCount/etc and crawl-level facts (hasSitemapXml,
// brokenLinks), nothing Visit-Somerset-specific. Thresholds below were
// pulled from a per-tenant settings table in the Toolkit; Virelo doesn't
// have an equivalent settings UI for these yet, so they're reasonable
// fixed defaults rather than configurable — revisit if tenants ask to
// tune them.
const TITLE_MIN_LENGTH = 10;
const TITLE_MAX_LENGTH = 70;
const META_MIN_LENGTH = 50;
const META_MAX_LENGTH = 160;
const THIN_CONTENT_WORD_COUNT = 150;
const EMPTY_PAGE_WORD_COUNT = 20;

export type RawIssue = { type: string; pageUrl: string | null; description: string };

function catalogOrFallback(type: string) {
  return (
    ISSUE_CATALOG[type] ?? {
      label: type,
      whyItMatters: '',
      recommendedFix: '',
      priority: 'medium' as const,
      difficulty: 'moderate' as const,
      impact: 'medium' as const,
    }
  );
}

export function analyzeAudit(crawl: CrawlResult): RawIssue[] {
  const issues: RawIssue[] = [];
  const push = (type: string, pageUrl: string | null, description: string) => issues.push({ type, pageUrl, description });

  const crawledPages = crawl.pages.filter((p) => p.statusCode !== null && p.statusCode < 400);

  for (const page of crawledPages) {
    if (!page.hasHttps) push('missing_https', page.pageUrl, 'This page is not served over HTTPS.');
    if (!page.hasCanonical) push('missing_canonical', page.pageUrl, 'No canonical tag found.');
    if (!page.hasViewport) push('missing_viewport', page.pageUrl, 'No viewport meta tag found.');
    if (page.redirectsCount > 1) push('redirect_chain', page.pageUrl, `This page went through ${page.redirectsCount} redirects before loading.`);

    if (!page.title) push('missing_title', page.pageUrl, 'No <title> tag found.');
    else if (page.title.length < TITLE_MIN_LENGTH) push('title_too_short', page.pageUrl, `Title is only ${page.title.length} characters.`);
    else if (page.title.length > TITLE_MAX_LENGTH) push('title_too_long', page.pageUrl, `Title is ${page.title.length} characters (search engines truncate long titles).`);

    if (!page.metaDescription) push('missing_meta_description', page.pageUrl, 'No meta description found.');
    else if (page.metaDescription.length < META_MIN_LENGTH) push('meta_too_short', page.pageUrl, `Meta description is only ${page.metaDescription.length} characters.`);
    else if (page.metaDescription.length > META_MAX_LENGTH) push('meta_too_long', page.pageUrl, `Meta description is ${page.metaDescription.length} characters.`);

    if (!page.h1) push('missing_h1', page.pageUrl, 'No H1 heading found.');
    if (page.h2Count > 1 && !page.h1) push('poor_heading_structure', page.pageUrl, 'Page uses H2s without a preceding H1.');

    if (page.wordCount <= EMPTY_PAGE_WORD_COUNT) push('empty_page', page.pageUrl, 'This page has almost no text content.');
    else if (page.wordCount < THIN_CONTENT_WORD_COUNT) push('thin_content', page.pageUrl, `This page has only ${page.wordCount} words.`);

    if (page.missingAltCount > 0) {
      push('missing_alt_text', page.pageUrl, `${page.missingAltCount} of ${page.imageCount} image(s) on this page are missing alt text.`);
    }

    if (page.statusCode === 404) push('error_404', page.pageUrl, 'This page returned a 404 Not Found.');
    else if (page.statusCode !== null && page.statusCode >= 500) push('server_error', page.pageUrl, `This page returned a ${page.statusCode} server error.`);
  }

  // Duplicate title/meta-description detection across pages in this crawl.
  const byTitle = new Map<string, string[]>();
  const byMeta = new Map<string, string[]>();
  for (const page of crawledPages) {
    if (page.title) byTitle.set(page.title, [...(byTitle.get(page.title) ?? []), page.pageUrl]);
    if (page.metaDescription) byMeta.set(page.metaDescription, [...(byMeta.get(page.metaDescription) ?? []), page.pageUrl]);
  }
  for (const urls of byTitle.values()) {
    if (urls.length > 1) for (const url of urls) push('duplicate_title', url, 'This title is used on more than one page.');
  }
  for (const urls of byMeta.values()) {
    if (urls.length > 1) for (const url of urls) push('duplicate_meta_description', url, 'This meta description is used on more than one page.');
  }

  if (!crawl.hasSitemapXml) push('missing_sitemap', null, 'No sitemap.xml found at the site root.');
  if (!crawl.hasRobotsTxt) push('missing_robots', null, 'No robots.txt found at the site root.');

  for (const link of crawl.brokenLinks) {
    if (link.sourcePageUrl === link.brokenUrl) continue; // already covered by error_404/server_error above
    const type = link.linkType === 'internal' ? 'broken_internal_link' : 'broken_external_link';
    const status = link.statusCode ? `${link.statusCode}` : 'unreachable';
    push(type, link.sourcePageUrl, `Link to ${link.brokenUrl} returned ${status}.`);
  }

  return issues;
}

export function issueCounts(issues: RawIssue[]): { type: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const issue of issues) counts.set(issue.type, (counts.get(issue.type) ?? 0) + 1);
  return [...counts.entries()].map(([type, count]) => ({ type, count }));
}

export { catalogOrFallback };
