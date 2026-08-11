// Ported from the Toolkit's scoringService.js — a pure function of
// {issueType, count} tuples, with zero knowledge of URLs/HTML/crawling, so
// it's the cleanest port in the whole audit engine. One change: the
// Toolkit's "Performance" category (large_image/slow_page deductions,
// 0.1 weight) was provisioned for but never actually implemented anywhere
// in its codebase — no check produced those issue types. Rather than port
// a category that always shows 100/100, it's dropped here and the other
// 5 categories' weights are normalized to fill the gap (see
// calculateScores' division by CATEGORY_WEIGHT_SUM).

export type AuditCategory = 'technical' | 'metadata' | 'content' | 'accessibility' | 'link_health';

const DEDUCTIONS: Record<string, number> = {
  missing_https: 20,
  missing_canonical: 4,
  missing_viewport: 8,
  missing_sitemap: 6,
  missing_robots: 4,
  redirect_chain: 6,
  missing_title: 20,
  duplicate_title: 10,
  title_too_short: 5,
  title_too_long: 5,
  missing_meta_description: 15,
  duplicate_meta_description: 8,
  meta_too_short: 4,
  meta_too_long: 4,
  missing_h1: 15,
  multiple_h1: 8,
  poor_heading_structure: 6,
  empty_heading: 4,
  thin_content: 10,
  empty_page: 20,
  missing_cta: 5,
  missing_alt_text: 3,
  poor_image_labelling: 5,
  form_label_missing: 6,
  broken_internal_link: 8,
  broken_external_link: 5,
  error_404: 10,
  server_error: 15,
};

const CATEGORY_MAP: Record<string, AuditCategory> = {
  missing_https: 'technical',
  missing_canonical: 'technical',
  missing_viewport: 'technical',
  missing_sitemap: 'technical',
  missing_robots: 'technical',
  redirect_chain: 'technical',
  missing_title: 'metadata',
  duplicate_title: 'metadata',
  title_too_short: 'metadata',
  title_too_long: 'metadata',
  missing_meta_description: 'metadata',
  duplicate_meta_description: 'metadata',
  meta_too_short: 'metadata',
  meta_too_long: 'metadata',
  missing_h1: 'content',
  multiple_h1: 'content',
  poor_heading_structure: 'content',
  empty_heading: 'content',
  thin_content: 'content',
  empty_page: 'content',
  missing_cta: 'content',
  missing_alt_text: 'accessibility',
  poor_image_labelling: 'accessibility',
  form_label_missing: 'accessibility',
  broken_internal_link: 'link_health',
  broken_external_link: 'link_health',
  error_404: 'link_health',
  server_error: 'link_health',
};

export const CATEGORY_WEIGHTS: Record<AuditCategory, number> = {
  technical: 0.15,
  metadata: 0.2,
  content: 0.2,
  accessibility: 0.15,
  link_health: 0.2,
};
const CATEGORY_WEIGHT_SUM = Object.values(CATEGORY_WEIGHTS).reduce((sum, w) => sum + w, 0);

const CRITICAL_TYPES = new Set(['missing_https', 'missing_title', 'missing_h1', 'empty_page', 'broken_internal_link', 'error_404', 'server_error']);
const MINOR_TYPES = new Set([
  'title_too_short',
  'title_too_long',
  'meta_too_short',
  'meta_too_long',
  'poor_heading_structure',
  'empty_heading',
  'missing_cta',
  'missing_alt_text',
]);

export function issueSeverity(issueType: string): 'critical' | 'warning' | 'minor' {
  if (CRITICAL_TYPES.has(issueType)) return 'critical';
  if (MINOR_TYPES.has(issueType)) return 'minor';
  return 'warning';
}

export function issueCategory(issueType: string): AuditCategory | null {
  return CATEGORY_MAP[issueType] ?? null;
}

export type IssueCount = { type: string; count?: number };

export type CategoryScores = Record<AuditCategory, number>;

export type ScoreResult = {
  overallScore: number;
  categoryScores: CategoryScores;
  label: 'Excellent' | 'Good' | 'Needs work' | 'Critical';
  status: 'good' | 'amber' | 'critical';
};

function scoreLabel(score: number): ScoreResult['label'] {
  if (score >= 90) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Needs work';
  return 'Critical';
}

function scoreStatus(score: number): ScoreResult['status'] {
  if (score >= 70) return 'good';
  if (score >= 50) return 'amber';
  return 'critical';
}

export function calculateScores(issueCounts: IssueCount[]): ScoreResult {
  const categoryTotals: Record<AuditCategory, number> = { technical: 0, metadata: 0, content: 0, accessibility: 0, link_health: 0 };

  for (const { type, count = 1 } of issueCounts) {
    const deduction = DEDUCTIONS[type];
    const category = CATEGORY_MAP[type];
    if (!deduction || !category) continue;
    categoryTotals[category] += deduction * count;
  }

  const categoryScores = {} as CategoryScores;
  for (const category of Object.keys(categoryTotals) as AuditCategory[]) {
    categoryScores[category] = Math.max(0, Math.round(100 - categoryTotals[category]));
  }

  let overall = 0;
  for (const [category, weight] of Object.entries(CATEGORY_WEIGHTS) as [AuditCategory, number][]) {
    overall += categoryScores[category] * (weight / CATEGORY_WEIGHT_SUM);
  }
  overall = Math.max(0, Math.min(100, Math.round(overall)));

  return { overallScore: overall, categoryScores, label: scoreLabel(overall), status: scoreStatus(overall) };
}
