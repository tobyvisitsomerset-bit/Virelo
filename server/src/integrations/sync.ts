import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { integrations } from '../db/schema.js';
import { getValidAccessToken } from '../services/integrationService.js';
import { normalizeMetrics, normalizeDetailTable, type NormalizedMetric, type DetailTable } from './metrics.js';
import { fetchGa4AccountSummaries, fetchGa4Report } from './providers/ga4.js';
import { fetchFacebookSyncData } from './providers/meta.js';

export type SyncResult = { ok: true; metrics: NormalizedMetric[] } | { ok: false; error: string };

// The data-fetch half of a sync is still necessarily provider-specific —
// every API has a different shape, no framework can paper over that. This
// registry is the seam: a provider's fetch function plugs in here and gets
// the shared bookkeeping below (lastSyncedAt/lastSyncStatus/lastSyncError)
// for free. Providers with no entry here still connect and store tokens
// fine — they just have nothing to sync yet.
const DATA_SYNC_HANDLERS: Record<string, (accessToken: string) => Promise<unknown>> = {
  ga4: async (accessToken) => {
    const summaries = await fetchGa4AccountSummaries(accessToken);
    const propertyPath = summaries.accountSummaries?.[0]?.propertySummaries?.[0]?.property;
    if (!propertyPath) return null;
    return fetchGa4Report(accessToken, propertyPath);
  },
  facebook: async (accessToken) => fetchFacebookSyncData(accessToken),
};

// No scheduler calls this on an interval yet — see README.md "Known
// limitations". Today it runs on-demand (integration detail page's "Sync
// now" / "Test connection" action) and once right after a fresh OAuth
// connect. Wiring an actual interval scheduler (respecting each provider's
// declared syncFrequencyMinutes) is future work, deliberately not built
// speculatively here.
export async function runSync(tenantId: string, provider: string): Promise<SyncResult> {
  const accessToken = await getValidAccessToken(tenantId, provider);
  if (!accessToken) {
    const error = 'Not connected, or the stored token could not be refreshed';
    await recordSyncOutcome(tenantId, provider, 'error', error, undefined, undefined);
    return { ok: false, error };
  }

  const handler = DATA_SYNC_HANDLERS[provider];
  if (!handler) {
    // Connection is valid, there's just no data-sync implementation for
    // this provider yet — not an error, most catalog providers are here.
    await recordSyncOutcome(tenantId, provider, 'success', null, null, null);
    return { ok: true, metrics: [] };
  }

  try {
    const raw = await handler(accessToken);
    const metrics = normalizeMetrics(provider, raw);
    const detailTable = normalizeDetailTable(provider, raw);
    await recordSyncOutcome(tenantId, provider, 'success', null, metrics, detailTable);
    return { ok: true, metrics };
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Sync failed';
    // Deliberately don't touch lastMetrics/lastDetailRows here — a failed
    // sync shouldn't wipe out the last known-good data the UI is showing.
    await recordSyncOutcome(tenantId, provider, 'error', error, undefined, undefined);
    return { ok: false, error };
  }
}

async function recordSyncOutcome(
  tenantId: string,
  provider: string,
  status: 'success' | 'error',
  error: string | null,
  metrics: NormalizedMetric[] | null | undefined,
  detailTable: DetailTable | null | undefined
) {
  const set: Record<string, unknown> = { lastSyncedAt: new Date(), lastSyncStatus: status, lastSyncError: error, updatedAt: new Date() };
  // `undefined` means "leave the column as-is"; `null` or a real value both
  // explicitly overwrite it (null when there's genuinely nothing to report,
  // e.g. no DATA_SYNC_HANDLERS entry for this provider).
  if (metrics !== undefined) set.lastMetrics = metrics;
  if (detailTable !== undefined) set.lastDetailRows = detailTable;
  await db
    .update(integrations)
    .set(set)
    .where(and(eq(integrations.tenantId, tenantId), eq(integrations.provider, provider)));
}
