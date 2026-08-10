import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';

// Instagram gets its own config rather than sharing meta.ts's Facebook one
// (see the note there) — this uses Meta's newer "Instagram API with
// Instagram Login" product, which lets someone sign into Instagram
// directly rather than going through a linked Facebook Page. Real
// prerequisites worth knowing before this can actually be tested:
//
//   1. The Instagram account must be a Professional account (Business or
//      Creator) — Meta discontinued API access for personal accounts
//      entirely (the old Instagram Basic Display API is gone). A personal
//      account has to be converted first, in the Instagram app itself
//      (Settings > Account type and tools > Switch to professional account).
//   2. A Meta developer app is required, with the "Instagram Business
//      Login" product added — this generates its own Instagram App
//      ID/Secret, separate from any Facebook App ID/Secret even within
//      the same Meta app dashboard. That's what INSTAGRAM_CLIENT_ID/
//      SECRET below are for.
//   3. Like Facebook, this has no refresh_token grant. A short-lived token
//      (~1h) from the initial exchange gets swapped for a long-lived one
//      (~60 days) via a separate GET to
//      graph.instagram.com/access_token?grant_type=ig_exchange_token, and
//      *that* gets renewed via grant_type=ig_refresh_token before it
//      expires — neither is the standard OAuth2 refresh_token grant, so
//      supportsStandardRefresh is false and neither exchange is wired up
//      yet (falls back to prompting a reconnect on expiry, same as Meta).
//   4. instagram_business_basic is the minimum scope for reading profile/
//      media — that alone should not require Meta App Review for the
//      app's own admins/developers/testers, only for public-facing use
//      beyond that. Not marked requiresProviderApproval for that reason,
//      but this hasn't been exercised against a real app yet — verify
//      against Meta's current docs before assuming it holds.
export const instagramProvider: OAuthProviderConfig = {
  key: 'instagram',
  name: 'Instagram',
  authorizeUrl: 'https://www.instagram.com/oauth/authorize',
  tokenUrl: 'https://api.instagram.com/oauth/access_token',
  scopes: ['instagram_business_basic'],
  requiredEnvVars: ['INSTAGRAM_CLIENT_ID', 'INSTAGRAM_CLIENT_SECRET'],
  clientId: () => config.instagramClientId,
  clientSecret: () => config.instagramClientSecret,
  redirectUri: () => `${config.appUrl}/api/public/oauth/callback/instagram`,
  syncFrequencyMinutes: 60,
  supportsStandardRefresh: false,
};
