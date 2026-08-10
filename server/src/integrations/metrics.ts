// Canonical metric structure — the piece that stops every new provider from
// needing its own bespoke dashboard. A provider's raw API response gets
// mapped, once, into this shape by that provider's mapper below; every
// dashboard/report reads the canonical shape and never needs to know
// "followers" vs "subscribers" vs "connections" is the same underlying
// concept.
export type CanonicalMetricKey = 'audience' | 'traffic' | 'engagement' | 'commercial';

export const CANONICAL_METRIC_LABELS: Record<CanonicalMetricKey, string> = {
  audience: 'Audience', // followers, subscribers, connections, contacts
  traffic: 'Traffic', // clicks, sessions, visits, impressions
  engagement: 'Engagement', // reactions, likes, comments, opens
  commercial: 'Commercial', // revenue, payments, transactions, orders
};

export type NormalizedMetric = {
  key: CanonicalMetricKey;
  label: string; // canonical label, e.g. "Audience"
  sourceLabel: string; // what the provider actually called it, e.g. "Followers"
  value: number;
  provider: string;
};

export type MetricMapper = (raw: unknown) => NormalizedMetric[];

// Populated by each provider that has a real (not mock) data-sync
// implementation — see integrations/providers/*.ts and sync.ts. Providers
// without a mapper here simply don't contribute to normalized dashboards
// yet; they still connect and store tokens fine.
export const METRIC_MAPPERS: Record<string, MetricMapper> = {};

export function registerMetricMapper(providerKey: string, mapper: MetricMapper) {
  METRIC_MAPPERS[providerKey] = mapper;
}

export function normalizeMetrics(providerKey: string, raw: unknown): NormalizedMetric[] {
  const mapper = METRIC_MAPPERS[providerKey];
  return mapper ? mapper(raw) : [];
}
