import type { OAuthProviderConfig } from './types.js';
import { ga4Provider } from './providers/ga4.js';
import { xeroProvider } from './providers/xero.js';
import { hubspotProvider } from './providers/hubspot.js';
import { mailchimpProvider } from './providers/mailchimp.js';
import { metaProvider } from './providers/meta.js';
import { instagramProvider } from './providers/instagram.js';

// The plug-in point. Adding a new standard OAuth2 provider is: write a
// config in integrations/providers/, import it here, add one line. Nothing
// else in the app (routes, callback, token refresh) needs to change — see
// integrations/README.md.
const OAUTH_PROVIDER_CONFIGS: Record<string, OAuthProviderConfig> = {
  ga4: ga4Provider,
  xero: xeroProvider,
  hubspot: hubspotProvider,
  mailchimp: mailchimpProvider,
  facebook: metaProvider,
  instagram: instagramProvider,
};

export function getOAuthProviderConfig(providerKey: string): OAuthProviderConfig | undefined {
  return OAUTH_PROVIDER_CONFIGS[providerKey];
}

export function hasOAuthProviderConfig(providerKey: string): boolean {
  return providerKey in OAUTH_PROVIDER_CONFIGS;
}

export function credentialsConfigured(providerConfig: OAuthProviderConfig): boolean {
  return Boolean(providerConfig.clientId() && providerConfig.clientSecret());
}
