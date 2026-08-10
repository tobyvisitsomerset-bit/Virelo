import type { OAuthProviderConfig, OAuthTokens } from './types.js';

// Generic OAuth 2.0 authorization-code flow (RFC 6749 §4.1) — works for any
// provider that follows the standard, parametrized entirely by the config
// object. Google, Xero, HubSpot and Mailchimp (among others) all implement
// this same shape; provider-specific quirks live in their config, not here.

export function buildAuthUrl(providerConfig: OAuthProviderConfig, state: string): string {
  const clientId = providerConfig.clientId();
  if (!clientId) throw new Error(`${providerConfig.key}: OAuth client ID is not configured`);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: providerConfig.redirectUri(),
    response_type: 'code',
    scope: providerConfig.scopes.join(' '),
    state,
    ...providerConfig.extraAuthParams,
  });
  return `${providerConfig.authorizeUrl}?${params.toString()}`;
}

type TokenResponse = { access_token: string; refresh_token?: string; expires_in: number };

export async function exchangeCode(providerConfig: OAuthProviderConfig, code: string): Promise<OAuthTokens> {
  const clientId = providerConfig.clientId();
  const clientSecret = providerConfig.clientSecret();
  if (!clientId || !clientSecret) throw new Error(`${providerConfig.key}: OAuth credentials are not configured`);

  const res = await fetch(providerConfig.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: providerConfig.redirectUri(),
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) throw new Error(`${providerConfig.key}: token exchange failed (${res.status}) ${await res.text()}`);

  const data = (await res.json()) as TokenResponse;
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
}

export async function refreshAccessToken(providerConfig: OAuthProviderConfig, refreshToken: string): Promise<{ accessToken: string; expiresAt: Date }> {
  const clientId = providerConfig.clientId();
  const clientSecret = providerConfig.clientSecret();
  if (!clientId || !clientSecret) throw new Error(`${providerConfig.key}: OAuth credentials are not configured`);

  const res = await fetch(providerConfig.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error(`${providerConfig.key}: token refresh failed (${res.status}) ${await res.text()}`);

  const data = (await res.json()) as TokenResponse;
  return { accessToken: data.access_token, expiresAt: new Date(Date.now() + data.expires_in * 1000) };
}
