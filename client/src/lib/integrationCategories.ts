import type { IntegrationStatus } from './api.ts';

export const CATEGORY_ORDER = [
  'Website & Analytics',
  'Social Media',
  'Email Marketing',
  'CRM & Leads',
  'E-commerce',
  'Payments & Revenue',
  'Finance',
  'Productivity',
  'Bookings',
];

// URL-safe slug for a category, used by the Toolkit category pages
// (routes/tenant/toolkit/:category). Kept alongside CATEGORY_ORDER since
// both need to agree on the same set of category strings.
export function categorySlug(category: string): string {
  return category.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function categoryFromSlug(slug: string): string | undefined {
  return CATEGORY_ORDER.find((category) => categorySlug(category) === slug);
}

export function groupByCategory(integrations: IntegrationStatus[]): [string, IntegrationStatus[]][] {
  const groups = new Map<string, IntegrationStatus[]>();
  for (const integration of integrations) {
    const list = groups.get(integration.category) ?? [];
    list.push(integration);
    groups.set(integration.category, list);
  }
  return CATEGORY_ORDER.filter((category) => groups.has(category)).map((category) => [category, groups.get(category)!]);
}
