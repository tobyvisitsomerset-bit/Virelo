import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { integrations } from '../db/schema.js';
import { INTEGRATION_PROVIDERS, type IntegrationProviderKey } from '../constants/integrationProviders.js';
import { decryptToken, encryptToken } from '../utils/tokenEncryption.js';
import { refreshAccessToken as engineRefreshAccessToken } from '../integrations/oauthEngine.js';
import { getOAuthProviderConfig } from '../integrations/registry.js';
import { computeReadiness } from '../integrations/readiness.js';
import type { NormalizedMetric, DetailTable } from '../integrations/metrics.js';

export async function listIntegrationsForTenant(tenantId: string) {
  const rows = await db.select().from(integrations).where(eq(integrations.tenantId, tenantId));
  const byProvider = new Map(rows.map((row) => [row.provider, row]));

  return INTEGRATION_PROVIDERS.map((provider) => {
    const existing = byProvider.get(provider.key) ?? null;
    const providerConfig = getOAuthProviderConfig(provider.key);
    return {
      provider: provider.key,
      name: provider.name,
      description: provider.description,
      category: provider.category,
      iconSlug: provider.iconSlug,
      oauthSupported: Boolean(providerConfig),
      status: existing?.status ?? 'not_connected',
      accountLabel: existing?.providerAccountLabel ?? null,
      connectedAt: existing?.connectedAt ?? null,
      lastSyncedAt: existing?.lastSyncedAt ?? null,
      lastSyncError: existing?.lastSyncError ?? null,
      lastMetrics: (existing?.lastMetrics as NormalizedMetric[] | null) ?? null,
      lastDetailRows: (existing?.lastDetailRows as DetailTable | null) ?? null,
      readiness: computeReadiness(providerConfig, existing),
      requiredScopes: providerConfig?.scopes.length ? providerConfig.scopes : null,
      requiresProviderApproval: providerConfig?.requiresProviderApproval ?? false,
    };
  });
}

// Non-OAuth stub connect (used by providers that don't have a real flow
// wired up yet — see INTEGRATION_PROVIDERS.oauthSupported).
export async function connectIntegration(tenantId: string, provider: IntegrationProviderKey, userId: string) {
  const [row] = await db
    .insert(integrations)
    .values({ tenantId, provider, status: 'connected', connectedBy: userId, connectedAt: new Date() })
    .onConflictDoUpdate({
      target: [integrations.tenantId, integrations.provider],
      set: { status: 'connected', connectedBy: userId, connectedAt: new Date(), updatedAt: new Date() },
    })
    .returning();
  return row;
}

export async function disconnectIntegration(tenantId: string, provider: IntegrationProviderKey) {
  const [row] = await db
    .update(integrations)
    .set({
      status: 'disabled',
      // Clear tokens on disconnect — no reason to keep a decryptable
      // credential around once the customer has revoked the connection.
      accessTokenEncrypted: null,
      refreshTokenEncrypted: null,
      tokenExpiresAt: null,
      scopes: null,
      providerAccountLabel: null,
      lastSyncStatus: null,
      lastSyncError: null,
      lastMetrics: null,
      lastDetailRows: null,
      updatedAt: new Date(),
    })
    .where(and(eq(integrations.tenantId, tenantId), eq(integrations.provider, provider)))
    .returning();
  return row ?? null;
}

export type StoreOAuthTokensInput = {
  tenantId: string;
  provider: IntegrationProviderKey;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date;
  scopes: string;
  accountLabel: string | null;
  userId: string;
};

export async function storeOAuthTokens(input: StoreOAuthTokensInput) {
  const values = {
    tenantId: input.tenantId,
    provider: input.provider,
    status: 'connected' as const,
    accessTokenEncrypted: encryptToken(input.accessToken),
    // A refresh token is only issued on the first consent (or when forced
    // via prompt=consent) — if this connect didn't return one, keep
    // whatever was already stored rather than wiping it out.
    ...(input.refreshToken ? { refreshTokenEncrypted: encryptToken(input.refreshToken) } : {}),
    tokenExpiresAt: input.expiresAt,
    scopes: input.scopes,
    providerAccountLabel: input.accountLabel,
    connectedBy: input.userId,
    connectedAt: new Date(),
    lastSyncStatus: null,
    lastSyncError: null,
    lastMetrics: null,
    lastDetailRows: null,
    updatedAt: new Date(),
  };

  const [row] = await db
    .insert(integrations)
    .values(values)
    .onConflictDoUpdate({ target: [integrations.tenantId, integrations.provider], set: values })
    .returning();
  return row;
}

const REFRESH_BUFFER_MS = 2 * 60 * 1000; // refresh a couple minutes before actual expiry

// Returns a live, usable access token for this tenant's connection to
// `provider` — transparently refreshing and persisting a new one if the
// stored token is expired or about to be, via the generic OAuth engine
// (see integrations/oauthEngine.ts and integrations/registry.ts). Works
// for any registered provider, not just Google — this is what lets
// getValidAccessToken stay a single function instead of one per provider.
// Returns null if never connected, or if the provider doesn't support a
// silent refresh (see OAuthProviderConfig.supportsStandardRefresh) and the
// token has expired — the caller should prompt a reconnect in that case.
export async function getValidAccessToken(tenantId: string, provider: string): Promise<string | null> {
  const [row] = await db
    .select()
    .from(integrations)
    .where(and(eq(integrations.tenantId, tenantId), eq(integrations.provider, provider)));

  if (!row || row.status !== 'connected' || !row.accessTokenEncrypted) return null;

  const stillValid = row.tokenExpiresAt && row.tokenExpiresAt.getTime() - REFRESH_BUFFER_MS > Date.now();
  if (stillValid) return decryptToken(row.accessTokenEncrypted);

  const providerConfig = getOAuthProviderConfig(provider);
  if (!providerConfig?.supportsStandardRefresh || !row.refreshTokenEncrypted) return null;

  const refreshed = await engineRefreshAccessToken(providerConfig, decryptToken(row.refreshTokenEncrypted));

  await db
    .update(integrations)
    .set({ accessTokenEncrypted: encryptToken(refreshed.accessToken), tokenExpiresAt: refreshed.expiresAt, updatedAt: new Date() })
    .where(eq(integrations.id, row.id));

  return refreshed.accessToken;
}
