function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  databaseUrl: required('DATABASE_URL'),
  platformOwnerEmail: process.env.PLATFORM_OWNER_EMAIL,
  platformOwnerBootstrapPassword: process.env.PLATFORM_OWNER_BOOTSTRAP_PASSWORD,
  resendApiKey: process.env.RESEND_API_KEY,
  // Resend's shared sandbox sender — works with no domain verification, but
  // can only deliver to the email address the Resend account was signed up
  // with until a real domain is verified. Override once a domain is ready.
  resendFromEmail: process.env.RESEND_FROM_EMAIL || 'Virelo <onboarding@resend.dev>',
  // Where the client app is reachable from a browser — used to build links
  // in emails (invitations, etc). In production the client is served from
  // this same process, so this is just this service's own public URL.
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  // 32-byte key, hex-encoded (64 hex chars) — encrypts OAuth tokens at
  // rest, see utils/tokenEncryption.ts. Required once any OAuth
  // integration is in use; validated lazily there rather than here so the
  // app still boots for deployments that haven't set it yet.
  tokenEncryptionKey: process.env.TOKEN_ENCRYPTION_KEY || '',
  googleOAuthClientId: process.env.GOOGLE_OAUTH_CLIENT_ID,
  googleOAuthClientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
  // Placeholder providers (see integrations/providers/) — undefined until
  // Toby registers the developer app and sets these on Railway. Each
  // provider's readiness status (integrations/readiness.ts) reports
  // "requires_credentials" until both halves of a pair are set.
  metaClientId: process.env.META_CLIENT_ID,
  metaClientSecret: process.env.META_CLIENT_SECRET,
  hubspotClientId: process.env.HUBSPOT_CLIENT_ID,
  hubspotClientSecret: process.env.HUBSPOT_CLIENT_SECRET,
  mailchimpClientId: process.env.MAILCHIMP_CLIENT_ID,
  mailchimpClientSecret: process.env.MAILCHIMP_CLIENT_SECRET,
  xeroClientId: process.env.XERO_CLIENT_ID,
  xeroClientSecret: process.env.XERO_CLIENT_SECRET,
  instagramClientId: process.env.INSTAGRAM_CLIENT_ID,
  instagramClientSecret: process.env.INSTAGRAM_CLIENT_SECRET,
  // One shared platform-level key (like the OAuth client credentials
  // above), not per-tenant — undefined until Toby adds it, validated
  // lazily in claudeService.ts so the app boots fine without it. RED TEAM
  // reports itself as "not connected" until this is set.
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  claudeModel: process.env.CLAUDE_MODEL || 'claude-sonnet-5',
};
