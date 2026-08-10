import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';
import { registerMetricMapper, type NormalizedMetric, CANONICAL_METRIC_LABELS } from '../metrics.js';

// Meta (Facebook Pages / Instagram) diverges from the standard in ways
// worth knowing before wiring this up for real:
//   1. No refresh_token grant. Short-lived tokens (~1-2h) are exchanged for
//      a long-lived token (~60 days) via a separate GET to
//      /oauth/access_token with grant_type=fb_exchange_token — not a
//      refresh_token grant, so supportsStandardRefresh is false here.
//      When Meta is actually wired up, expiry should trigger a reconnect
//      prompt rather than a silent refresh, until that exchange helper
//      is built.
//   2. requiresProviderApproval is true: pages_read_engagement and most
//      other useful Page/Insights scopes are gated behind Meta App
//      Review even once the app itself and credentials exist — code can't
//      detect review status, so this only shows as an informational note,
//      not a hard block.
//   3. Registered under the catalog key `facebook` — this is Facebook
//      Pages specifically. Instagram has its own separate config
//      (providers/instagram.ts, via Meta's newer "Instagram Business
//      Login" product) rather than being a copy of this one, since it
//      lets someone sign into Instagram directly instead of going through
//      a linked Facebook Page.
//   4. The token we store from the OAuth exchange is a *User* access
//      token, but real Page data needs a *Page* access token (returned per
//      page by /me/accounts, derived from the user token). Rather than
//      store a separately-selected page token, fetchFacebookPages() is
//      called fresh each time (account-label fetch at connect, and again
//      at every sync) and the first page's token is used for that one
//      call — same "just take the first one" simplification GA4 uses for
//      picking a property. No page-picker UX yet if someone manages more
//      than one Page.

type FacebookPage = { id: string; name: string; access_token: string; followers_count?: number };

export async function fetchFacebookPages(userAccessToken: string): Promise<FacebookPage[]> {
  const res = await fetch(
    `https://graph.facebook.com/v19.0/me/accounts?fields=id,name,access_token,followers_count&access_token=${encodeURIComponent(userAccessToken)}`
  );
  if (!res.ok) throw new Error(`Facebook /me/accounts failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { data?: FacebookPage[] };
  return data.data ?? [];
}

export async function fetchFacebookAccountLabel(userAccessToken: string): Promise<string | null> {
  const pages = await fetchFacebookPages(userAccessToken);
  return pages[0]?.name ?? null;
}

export function mapFacebookMetrics(raw: unknown): NormalizedMetric[] {
  const pages = raw as FacebookPage[];
  const page = pages?.[0];
  if (!page || typeof page.followers_count !== 'number') return [];
  return [{ key: 'audience', label: CANONICAL_METRIC_LABELS.audience, sourceLabel: 'Page followers', value: page.followers_count, provider: 'facebook' }];
}
registerMetricMapper('facebook', mapFacebookMetrics);

export const metaProvider: OAuthProviderConfig = {
  key: 'facebook',
  name: 'Facebook Pages',
  authorizeUrl: 'https://www.facebook.com/v19.0/dialog/oauth',
  tokenUrl: 'https://graph.facebook.com/v19.0/oauth/access_token',
  scopes: ['pages_show_list', 'pages_read_engagement', 'business_management'],
  requiredEnvVars: ['META_CLIENT_ID', 'META_CLIENT_SECRET'],
  clientId: () => config.metaClientId,
  clientSecret: () => config.metaClientSecret,
  redirectUri: () => `${config.appUrl}/api/public/oauth/callback/facebook`,
  fetchAccountLabel: fetchFacebookAccountLabel,
  requiresProviderApproval: true,
  syncFrequencyMinutes: 60,
  supportsStandardRefresh: false,
};
