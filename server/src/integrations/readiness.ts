import type { OAuthProviderConfig } from './types.js';
import { credentialsConfigured } from './registry.js';

export type ReadinessStatus =
  | 'coming_soon' // no OAuth config registered for this provider yet
  | 'requires_credentials' // config exists, but env vars aren't set
  | 'requires_approval' // credentials exist, but the provider gates real use behind app review
  | 'ready' // fully configured, this tenant just hasn't connected yet
  | 'connected'
  | 'error' // connected, but the last sync failed
  | 'expired'; // connected, but the token has expired and can't be silently refreshed

type IntegrationRow = {
  status: 'not_connected' | 'connected' | 'error' | 'disabled';
  tokenExpiresAt: Date | null;
  refreshTokenEncrypted: string | null;
  lastSyncStatus: 'success' | 'error' | null;
} | null;

export function computeReadiness(providerConfig: OAuthProviderConfig | undefined, row: IntegrationRow): ReadinessStatus {
  if (row?.status === 'connected') {
    const canSilentlyRefresh = Boolean(providerConfig?.supportsStandardRefresh && row.refreshTokenEncrypted);
    const isExpired = row.tokenExpiresAt !== null && row.tokenExpiresAt.getTime() < Date.now();
    if (isExpired && !canSilentlyRefresh) return 'expired';
    if (row.lastSyncStatus === 'error') return 'error';
    return 'connected';
  }

  if (!providerConfig) return 'coming_soon';
  if (!credentialsConfigured(providerConfig)) return 'requires_credentials';
  if (providerConfig.requiresProviderApproval) return 'requires_approval';
  return 'ready';
}
