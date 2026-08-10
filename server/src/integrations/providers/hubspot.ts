import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';

// HubSpot follows standard OAuth2 + refresh_token grant. Scope kept to
// read-only contacts as a starting point — extend once we know which CRM
// data the CRM module actually needs. Not yet exercised against a real
// HubSpot app — verify scope names against HubSpot's current docs once
// HUBSPOT_CLIENT_ID/SECRET are set.
export const hubspotProvider: OAuthProviderConfig = {
  key: 'hubspot',
  name: 'HubSpot',
  authorizeUrl: 'https://app.hubspot.com/oauth/authorize',
  tokenUrl: 'https://api.hubapi.com/oauth/v1/token',
  scopes: ['crm.objects.contacts.read'],
  requiredEnvVars: ['HUBSPOT_CLIENT_ID', 'HUBSPOT_CLIENT_SECRET'],
  clientId: () => config.hubspotClientId,
  clientSecret: () => config.hubspotClientSecret,
  redirectUri: () => `${config.appUrl}/api/public/oauth/callback/hubspot`,
  syncFrequencyMinutes: 120,
  supportsStandardRefresh: true,
};
