import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';

// Mailchimp's OAuth2 diverges from the standard in two ways worth knowing
// before wiring this up for real:
//   1. It doesn't support scoped consent — access is all-or-nothing based
//      on what the app itself is approved for, so `scopes` is empty here.
//   2. Access tokens don't expire and no refresh_token is issued — hence
//      supportsStandardRefresh: false. There is nothing to refresh; the
//      token is used until Mailchimp itself revokes it (e.g. the user
//      disconnects the app from their Mailchimp account).
// A third quirk that isn't an auth concern but matters for the eventual
// data-sync service: every API call must be made against the account's own
// data-center subdomain (e.g. api.us6.mailchimp.com), discovered via a
// GET to https://login.mailchimp.com/oauth2/metadata with the access
// token — not needed for the auth handshake itself, just noted here so
// whoever builds Mailchimp's sync doesn't lose an afternoon to it.
export const mailchimpProvider: OAuthProviderConfig = {
  key: 'mailchimp',
  name: 'Mailchimp',
  authorizeUrl: 'https://login.mailchimp.com/oauth2/authorize',
  tokenUrl: 'https://login.mailchimp.com/oauth2/token',
  scopes: [],
  requiredEnvVars: ['MAILCHIMP_CLIENT_ID', 'MAILCHIMP_CLIENT_SECRET'],
  clientId: () => config.mailchimpClientId,
  clientSecret: () => config.mailchimpClientSecret,
  redirectUri: () => `${config.appUrl}/api/public/oauth/callback/mailchimp`,
  syncFrequencyMinutes: 120,
  supportsStandardRefresh: false,
};
