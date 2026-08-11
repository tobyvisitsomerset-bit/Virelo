import * as cheerio from 'cheerio';
import { assertPublicUrl, safeFetch } from './ssrfGuard.js';

// Generic breadth-first site crawl — ported from the Toolkit's
// crawlerService.js, which turned out to have no Visit-Somerset-specific
// logic in the crawl mechanics themselves (fetch/parse/queue/retry). The
// one thing that didn't port is CHROME_WITHIN_MAIN, a CSS-selector list
// scoped to VS's own CMS template chrome (nav tags, promo strips, related-
// content carousels) — meaningless for an arbitrary tenant's own site, so
// link-scoping here just strips <header>/<nav>/<footer> from <main> and
// nothing more site-specific than that.

const MAX_PAGES_DEFAULT = 15;
const MAX_CRAWL_MS_DEFAULT = 45_000;
const MAX_EXTERNAL_LINKS_CHECKED = 15;
const MAX_QUEUE_SIZE = MAX_PAGES_DEFAULT * 4; // loose cap so a link-heavy page can't blow up memory
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5MB — skip parsing anything larger

export type CrawledPage = {
  pageUrl: string;
  statusCode: number | null;
  finalUrl: string | null;
  title: string | null;
  metaDescription: string | null;
  h1: string | null;
  h2Count: number;
  wordCount: number;
  imageCount: number;
  missingAltCount: number;
  internalLinksCount: number;
  externalLinksCount: number;
  redirectsCount: number;
  hasHttps: boolean;
  hasCanonical: boolean;
  hasViewport: boolean;
};

export type BrokenLink = {
  sourcePageUrl: string;
  brokenUrl: string;
  statusCode: number | null;
  linkType: 'internal' | 'external';
};

export type CrawlResult = {
  pages: CrawledPage[];
  brokenLinks: BrokenLink[];
  hasRobotsTxt: boolean;
  hasSitemapXml: boolean;
  externalLinksChecked: number;
  truncated: boolean;
};

export type CrawlOptions = { maxPages?: number; maxCrawlMs?: number };

function blankPage(pageUrl: string, statusCode: number | null, finalUrl: string | null, redirectsCount = 0): CrawledPage {
  return {
    pageUrl,
    statusCode,
    finalUrl,
    title: null,
    metaDescription: null,
    h1: null,
    h2Count: 0,
    wordCount: 0,
    imageCount: 0,
    missingAltCount: 0,
    internalLinksCount: 0,
    externalLinksCount: 0,
    redirectsCount,
    hasHttps: (finalUrl ?? pageUrl).startsWith('https://'),
    hasCanonical: false,
    hasViewport: false,
  };
}

async function fetchAndAnalyzePage(
  pageUrl: string,
  origin: string
): Promise<{ page: CrawledPage; internalLinks: string[]; externalLinks: string[] }> {
  let response: Response;
  let finalUrl: string;
  let redirectCount: number;
  try {
    const result = await safeFetch(pageUrl);
    response = result.response;
    finalUrl = result.finalUrl;
    redirectCount = result.redirectCount;
  } catch {
    return { page: blankPage(pageUrl, null, null), internalLinks: [], externalLinks: [] };
  }

  if (!response.ok) {
    return { page: blankPage(pageUrl, response.status, finalUrl, redirectCount), internalLinks: [], externalLinks: [] };
  }

  const contentType = response.headers.get('content-type') || '';
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (!contentType.includes('text/html') || contentLength > MAX_BODY_BYTES) {
    return { page: blankPage(pageUrl, response.status, finalUrl, redirectCount), internalLinks: [], externalLinks: [] };
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  const title = $('title').first().text().trim() || null;
  const metaDescription = $('meta[name="description"]').attr('content')?.trim() || null;
  const h1 = $('h1').first().text().trim() || null;
  const h2Count = $('h2').length;
  const bodyText = $('body')
    .clone()
    .find('script, style, noscript')
    .remove()
    .end()
    .text()
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = bodyText ? bodyText.split(' ').length : 0;

  const images = $('img');
  let missingAltCount = 0;
  images.each((_, el) => {
    const alt = $(el).attr('alt');
    if (!alt || !alt.trim()) missingAltCount++;
  });

  const hasCanonical = $('link[rel="canonical"]').length > 0;
  const hasViewport = $('meta[name="viewport"]').length > 0;
  const hasHttps = finalUrl.startsWith('https://');

  // Scope link-reachability checks to <main>, minus its own chrome — same
  // pattern as the Toolkit, without the VS-specific class list.
  const mainEl = $('main');
  const contentScope = mainEl.length ? mainEl.clone().find('header, nav, footer').remove().end() : $.root();

  const internalLinks = new Set<string>();
  const externalLinks = new Set<string>();
  contentScope.find('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
    let resolved: URL;
    try {
      resolved = new URL(href, finalUrl);
    } catch {
      return;
    }
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
    resolved.hash = '';
    const link = resolved.toString();
    if (resolved.origin === origin) internalLinks.add(link);
    else externalLinks.add(link);
  });

  const page: CrawledPage = {
    pageUrl,
    statusCode: response.status,
    finalUrl,
    title,
    metaDescription,
    h1,
    h2Count,
    wordCount,
    imageCount: images.length,
    missingAltCount,
    internalLinksCount: internalLinks.size,
    externalLinksCount: externalLinks.size,
    redirectsCount: redirectCount,
    hasHttps,
    hasCanonical,
    hasViewport,
  };

  return { page, internalLinks: [...internalLinks], externalLinks: [...externalLinks] };
}

async function checkLinkStatus(url: string): Promise<number | null> {
  try {
    const head = await safeFetch(url, { method: 'HEAD' });
    if (head.response.status === 405 || head.response.status === 501) {
      const get = await safeFetch(url, { method: 'GET' });
      return get.response.status;
    }
    return head.response.status;
  } catch {
    return null;
  }
}

async function checkRobotsAndSitemap(origin: string): Promise<{ hasRobotsTxt: boolean; hasSitemapXml: boolean }> {
  const [robots, sitemap] = await Promise.all([checkLinkStatus(`${origin}/robots.txt`), checkLinkStatus(`${origin}/sitemap.xml`)]);
  return { hasRobotsTxt: robots !== null && robots < 400, hasSitemapXml: sitemap !== null && sitemap < 400 };
}

function normalizeUrl(url: URL): string {
  url.hash = '';
  return url.toString();
}

export async function crawlWebsite(startUrl: string, options: CrawlOptions = {}): Promise<CrawlResult> {
  const maxPages = options.maxPages ?? MAX_PAGES_DEFAULT;
  const deadline = Date.now() + (options.maxCrawlMs ?? MAX_CRAWL_MS_DEFAULT);

  // Fail fast on an obviously-invalid or private-target URL before doing
  // any crawl work at all.
  const start = await assertPublicUrl(startUrl);
  const origin = start.origin;

  const visited = new Set<string>();
  const queue: string[] = [normalizeUrl(start)];
  const pages: CrawledPage[] = [];
  const brokenLinks: BrokenLink[] = [];
  const externalLinksToCheck = new Set<string>();
  let truncated = false;

  while (queue.length > 0 && pages.length < maxPages) {
    if (Date.now() > deadline) {
      truncated = true;
      break;
    }
    const pageUrl = queue.shift()!;
    if (visited.has(pageUrl)) continue;
    visited.add(pageUrl);

    const { page, internalLinks, externalLinks } = await fetchAndAnalyzePage(pageUrl, origin);
    pages.push(page);
    for (const link of externalLinks) externalLinksToCheck.add(link);

    if (page.statusCode && page.statusCode >= 400) {
      brokenLinks.push({ sourcePageUrl: pageUrl, brokenUrl: pageUrl, statusCode: page.statusCode, linkType: 'internal' });
      continue;
    }

    for (const link of internalLinks) {
      if (!visited.has(link) && queue.length < MAX_QUEUE_SIZE) queue.push(link);
    }
  }
  if (queue.length > 0 && pages.length >= maxPages) truncated = true;

  let checkedExternal = 0;
  for (const link of externalLinksToCheck) {
    if (checkedExternal >= MAX_EXTERNAL_LINKS_CHECKED || Date.now() > deadline) {
      if (Date.now() > deadline) truncated = true;
      break;
    }
    checkedExternal++;
    const status = await checkLinkStatus(link);
    if (status === null || status >= 400) {
      brokenLinks.push({ sourcePageUrl: origin, brokenUrl: link, statusCode: status, linkType: 'external' });
    }
  }

  const { hasRobotsTxt, hasSitemapXml } = Date.now() > deadline ? { hasRobotsTxt: false, hasSitemapXml: false } : await checkRobotsAndSitemap(origin);

  return { pages, brokenLinks, hasRobotsTxt, hasSitemapXml, externalLinksChecked: checkedExternal, truncated };
}
