import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';

// Xero follows standard OAuth2 + refresh_token grant, so this fits the
// generic engine cleanly. `offline_access` is required to get a refresh
// token at all. Scope kept narrow (invoices only, read-only) — Xero moved
// to granular accounting scopes; prefer `accounting.invoices.read` over
// the older blanket `accounting.transactions` scope, which is deprecated
// for new apps. Not yet exercised against a real Xero app — verify scope
// names against Xero's current docs once XERO_CLIENT_ID/SECRET are set.
export const xeroProvider: OAuthProviderConfig = {
  key: 'xero',
  name: 'Xero',
  authorizeUrl: 'https://login.xero.com/identity/connect/authorize',
  tokenUrl: 'https://identity.xero.com/connect/token',
  scopes: ['openid', 'profile', 'email', 'accounting.invoices.read', 'offline_access'],
  requiredEnvVars: ['XERO_CLIENT_ID', 'XERO_CLIENT_SECRET'],
  clientId: () => config.xeroClientId,
  clientSecret: () => config.xeroClientSecret,
  redirectUri: () => `${config.appUrl}/api/public/oauth/callback/xero`,
  syncFrequencyMinutes: 240, // accounting data changes far less often than social/analytics
  supportsStandardRefresh: true,
};
