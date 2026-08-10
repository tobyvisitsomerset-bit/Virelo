import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';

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
//   3. Registered under the catalog key `facebook` for now. Instagram
//      Business accounts ride on a linked Facebook Page rather than having
//      their own login, so an `instagram` config isn't a copy of this one —
//      it needs a page/account-picker step this engine doesn't have yet.
//      Left unregistered (shows "Coming soon") until that UX is designed,
//      rather than guessing at it here.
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
  requiresProviderApproval: true,
  syncFrequencyMinutes: 60,
  supportsStandardRefresh: false,
};
