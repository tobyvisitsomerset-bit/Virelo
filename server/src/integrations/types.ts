// The Integration Engine's provider contract. Every OAuth2 provider plugs
// into the same auth flow (routes/tenant/integrations.ts,
// routes/public/oauthCallback.ts, integrationService.ts's token refresh) by
// registering one of these — see integrations/registry.ts. Adding a new
// standard OAuth2 provider should only ever require a new file in
// integrations/providers/ plus a metric mapper in integrations/metrics.ts,
// not changes to the routes, callback, or token-refresh logic. See
// integrations/README.md for the full walkthrough.
export type OAuthTokens = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date;
};

export type OAuthProviderConfig = {
  // Must match the provider `key` in constants/integrationProviders.ts.
  key: string;
  name: string;
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string[];
  // Read lazily (not at import time) so a missing env var only surfaces
  // when someone actually tries to use this provider, not at server boot —
  // and so `requiredEnvVars` below can double as the source of truth for
  // "are credentials present" without every config re-deriving it.
  requiredEnvVars: [string, string]; // [clientIdVar, clientSecretVar]
  clientId: () => string | undefined;
  clientSecret: () => string | undefined;
  redirectUri: () => string;
  // Provider-specific extras for the authorize step (e.g. Google's
  // access_type=offline / prompt=consent to force refresh-token issuance).
  extraAuthParams?: Record<string, string>;
  // Optional: fetch a human-readable label for what got connected (e.g. the
  // account email) once we have an access token.
  fetchAccountLabel?: (accessToken: string) => Promise<string | null>;
  // True for providers where having credentials configured still isn't
  // enough — Meta, for example, gates most useful scopes behind App Review
  // even after the app itself exists. Surfaced as an informational note in
  // readiness.ts, not a hard block (we can't verify review status from code).
  requiresProviderApproval?: boolean;
  // Declarative only for now — no scheduler consumes this yet (see
  // integrations/sync.ts and README.md "Known limitations"). Recorded here
  // so the registry is still the single source of truth once one exists.
  syncFrequencyMinutes: number;
  // Not all providers follow RFC 6749's refresh_token grant exactly.
  // Mailchimp's OAuth tokens don't expire and issue no refresh token;
  // Meta's don't use a refresh_token grant at all (long-lived token
  // exchange instead). Providers with quirks like this should set this to
  // false and give getValidAccessToken (integrationService.ts) nothing to
  // refresh — the stored token is simply used until the provider itself
  // invalidates it.
  supportsStandardRefresh: boolean;
};
