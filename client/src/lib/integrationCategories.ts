import type { IntegrationStatus } from './api.ts';

export const CATEGORY_ORDER = [
  'Marketing & Website',
  'Social Media',
  'Email Marketing',
  'CRM & Sales',
  'Ecommerce',
  'Productivity',
  'Bookings',
  'Accounting',
];

export function groupByCategory(integrations: IntegrationStatus[]): [string, IntegrationStatus[]][] {
  const groups = new Map<string, IntegrationStatus[]>();
  for (const integration of integrations) {
    const list = groups.get(integration.category) ?? [];
    list.push(integration);
    groups.set(integration.category, list);
  }
  return CATEGORY_ORDER.filter((category) => groups.has(category)).map((category) => [category, groups.get(category)!]);
}
