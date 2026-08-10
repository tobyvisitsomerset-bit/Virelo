import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';
import { registerMetricMapper, registerDetailMapper, type NormalizedMetric, type DetailTable, CANONICAL_METRIC_LABELS } from '../metrics.js';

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
type FacebookPost = { id: string; message?: string; created_time: string; likes?: { summary?: { total_count?: number } } };
export type FacebookSyncData = { page: FacebookPage; posts: FacebookPost[] } | null;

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

// The Page's own recent posts, with a like count each — real content tied
// to the specific page the customer connected, not a canned example.
// Deliberately using `likes.summary(true)` rather than the `insights` edge
// for reach/impressions: insights requires additional Advanced Access
// review on top of pages_read_engagement, while like counts on a Page's
// own posts are available with the Standard Access we already request.
export async function fetchFacebookRecentPosts(pageId: string, pageAccessToken: string, limit = 3): Promise<FacebookPost[]> {
  const res = await fetch(
    `https://graph.facebook.com/v19.0/${pageId}/posts?fields=message,created_time,likes.summary(true)&limit=${limit}&access_token=${encodeURIComponent(pageAccessToken)}`
  );
  if (!res.ok) throw new Error(`Facebook posts fetch failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { data?: FacebookPost[] };
  return data.data ?? [];
}

export async function fetchFacebookSyncData(userAccessToken: string): Promise<FacebookSyncData> {
  const pages = await fetchFacebookPages(userAccessToken);
  const page = pages[0];
  if (!page) return null;
  // Posts can fail independently of the page fetch above — e.g. Meta
  // hasn't granted Advanced Access for pages_read_engagement yet, which
  // gates the posts edge but not /me/accounts. Don't let that take down
  // the follower-count sync that was already working; fall back to an
  // empty post list, which the detail mapper below correctly renders as
  // "no real detail" (so the UI falls back to its labeled mock preview)
  // rather than erroring the whole sync.
  let posts: FacebookPost[] = [];
  try {
    posts = await fetchFacebookRecentPosts(page.id, page.access_token);
  } catch {
    // swallow — see comment above
  }
  return { page, posts };
}

export function mapFacebookMetrics(raw: unknown): NormalizedMetric[] {
  const data = raw as FacebookSyncData;
  if (!data || typeof data.page.followers_count !== 'number') return [];
  return [
    { key: 'audience', label: CANONICAL_METRIC_LABELS.audience, sourceLabel: 'Page followers', value: data.page.followers_count, provider: 'facebook' },
  ];
}
registerMetricMapper('facebook', mapFacebookMetrics);

function relativeDate(iso: string): string {
  const days = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000)));
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

export function mapFacebookDetailTable(raw: unknown): DetailTable | null {
  const data = raw as FacebookSyncData;
  if (!data || data.posts.length === 0) return null;
  return {
    title: 'Recent posts',
    columns: ['Post', 'Published', 'Likes'],
    rows: data.posts.map((post) => ({
      primary: post.message ? (post.message.length > 60 ? `${post.message.slice(0, 60)}…` : post.message) : '(No text)',
      secondary: relativeDate(post.created_time),
      value: (post.likes?.summary?.total_count ?? 0).toLocaleString('en-GB'),
    })),
  };
}
registerDetailMapper('facebook', mapFacebookDetailTable);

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
