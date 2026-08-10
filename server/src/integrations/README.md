# The Integration Engine

This is Virelo's reusable framework for connecting external services via
OAuth2. The goal: adding a new standard OAuth2 provider should mean writing
a config object and (eventually) a data-sync handler — never a new auth
flow, a new token-refresh path, or new tenant-isolation logic.

If you're adding a provider, you almost certainly only need to touch
`integrations/providers/` and `integrations/registry.ts`. Nothing else in
this document should need to change.

## How a connection actually happens

1. Client links to `GET /api/tenant/integrations/:provider/oauth/start`
   (real navigation, not a fetch — the browser needs to leave the SPA).
2. That route (`routes/tenant/integrations.ts`) looks up the provider's
   config via `registry.getOAuthProviderConfig`, signs a short-lived,
   tenant-bound `state` token (`utils/oauthState.ts`), and redirects to
   `oauthEngine.buildAuthUrl(config, state)`.
3. The provider's own consent screen runs. The customer approves (or
   doesn't) entirely on the provider's site — Virelo never sees a password.
4. Provider redirects back to `GET /api/public/oauth/callback/:provider`
   (`routes/public/oauthCallback.ts`) with a `code` and the `state` we
   signed. This route is intentionally public (the provider redirects the
   *browser* here, so it can't require our session cookie) — trust comes
   entirely from verifying the signed `state`, never from the request
   itself. **This is the CSRF defense**: a forged callback can't attribute
   a stolen `code` to an arbitrary tenant, because it has no way to produce
   a validly-signed `state`.
5. The callback exchanges the code for tokens via `oauthEngine.exchangeCode`,
   encrypts and stores them (`integrationService.storeOAuthTokens`), logs an
   activity entry, and kicks off one best-effort sync.

## Adding a new standard OAuth2 provider

"Standard" means: authorization-code grant, `refresh_token` grant for
renewal, JSON `{access_token, refresh_token, expires_in}` token response.
Google, Xero, and HubSpot all fit this. If your provider does too:

1. Create `integrations/providers/<name>.ts` exporting an
   `OAuthProviderConfig` (see `integrations/types.ts` for every field and
   what it's for). Look at `providers/xero.ts` as the simplest example.
2. Register it in `integrations/registry.ts`'s `OAUTH_PROVIDER_CONFIGS` map,
   keyed by the same string used as that provider's `key` in
   `constants/integrationProviders.ts`.
3. Add the two env vars named in your config's `requiredEnvVars` to
   `.env.example` and Railway.
4. That's it for auth. The provider now appears with "Ready to connect" in
   the Integrations page (once its env vars are set — "Requires setup"
   until then), Connect/Disconnect/reconnect-after-expiry all work, and
   `integrationService.getValidAccessToken` will silently refresh its
   tokens.
5. To actually sync data: add a fetch function to your provider file, wire
   it into `DATA_SYNC_HANDLERS` in `integrations/sync.ts`, and write a
   metric mapper (see below). Until you do this, the provider still
   connects fine — it just has nothing to report.

## Providers that don't fit the standard shape

Not every provider follows RFC 6749 exactly. Two real examples already in
the registry:

- **Mailchimp** — tokens don't expire, no refresh token is issued. Set
  `supportsStandardRefresh: false`; `getValidAccessToken` will use the
  stored token indefinitely rather than trying to refresh it.
- **Meta (Facebook/Instagram)** — no `refresh_token` grant at all; short-lived
  tokens are exchanged for a long-lived one via a *different* endpoint.
  Also set `supportsStandardRefresh: false` — until a long-lived-exchange
  helper is built, an expired Meta token surfaces as `readiness: 'expired'`
  and the fix is a full reconnect, not a silent refresh.

If your provider diverges further than that (a completely different grant
type, a signature-based auth scheme, etc.), it doesn't belong in
`oauthEngine.ts` — write its flow directly in its own provider file instead
of bending the generic engine to fit one outlier.

## Token storage & multi-tenant isolation

Every row in the `integrations` table belongs to exactly one `tenant_id`
(Virelo's organisation concept — see `db/schema.ts`). There is no
integration record that isn't tenant-scoped, and no query in this codebase
reads an integration without a `tenant_id` filter — `requireTenantScope`
middleware is the only source of `req.tenantId`, and every service function
here takes `tenantId` as its first argument. This isn't integration-specific
enforcement; it's the same pattern used everywhere else in Virelo.

Tokens are encrypted at rest (`utils/tokenEncryption.ts`, AES-256-GCM) and
never returned to the client or logged — the client only ever sees
`connected` + a human-readable `accountLabel`, never the token itself.
Disconnecting a tenant's integration (`integrationService.disconnectIntegration`)
clears the encrypted tokens from the row entirely, not just flips a flag.

## Readiness status

`integrations/readiness.ts` computes one of seven states per provider, per
tenant (see `IntegrationReadiness` in `client/src/lib/api.ts` for the exact
union): `coming_soon` (no config registered at all), `requires_credentials`
(config exists, env vars don't), `requires_approval` (credentials exist,
but the provider's own review process may still gate real use — see
`requiresProviderApproval` on the config; this is informational only, code
can't verify review status), `ready`, `connected`, `error` (last sync
failed), `expired` (token expired and couldn't be silently refreshed).

This is why `constants/integrationProviders.ts`'s catalog has no
`oauthSupported` flag of its own — `oauthSupported` and readiness are both
derived from whether a provider is in the registry, so there's exactly one
place that fact lives.

## Metric normalization

`integrations/metrics.ts` defines four canonical metric keys —
`audience` (followers/subscribers/connections/contacts), `traffic`
(clicks/sessions/visits/impressions), `engagement`
(reactions/likes/comments/opens), `commercial` (revenue/payments/orders) —
and a per-provider `MetricMapper: (raw) => NormalizedMetric[]`, registered
via `registerMetricMapper`. `providers/ga4.ts`'s `mapGa4Metrics` is the one
real example: it turns a GA4 Data API `runReport` response into
`{key: 'traffic', ...}` / `{key: 'audience', ...}` entries. The point is
that a future dashboard can read "audience" and "traffic" without caring
whether the number underneath came from GA4, Mailchimp, or LinkedIn.

Normalized metrics are computed on demand (inside `sync.ts`'s `runSync`)
and are **not persisted** anywhere yet — there's no metrics-history table.
Building one (with a retention/aggregation strategy) is a real follow-up
once a second provider beyond GA4 actually syncs real data, not something
worth guessing at today.

## Dynamic modules / dashboards

Connecting a provider already avoids empty dashboards — `client/src/pages/tenant/Overview.tsx`
and the sidebar (`layouts/TenantLayout.tsx`) both group integrations by
`category` (`constants/integrationProviders.ts`) and only render a
category's section once at least one of its integrations is connected. A
tenant that hasn't connected anything in Social Media sees no Social Media
section at all, on Overview or in the sidebar.

This is a *category*-level mechanism, separate from the App Store
(`modules`/`tenant_modules` tables, `pages/tenant/Modules.tsx`) — the App
Store's "modules" (Digital Toolkit, Analytics, CRM, …) are bigger,
manually-enabled business capabilities, not 1:1 with individual
integrations. Auto-enabling a specific App Store module the moment a
matching integration connects (e.g. Xero → a "Finance" module) would need
new catalog entries that map cleanly onto integration categories, which
don't exist yet — worth doing once there's a real Finance/Ecommerce module
to enable, not as a speculative wiring exercise now.

## Known limitations (read before assuming more works than does)

- **No real scheduler.** `syncFrequencyMinutes` on each provider config is
  declarative only — nothing currently reads it and runs syncs on an
  interval. Syncing today happens on-demand (integration detail page's
  "Sync now") and once right after a fresh OAuth connect. Wiring an actual
  scheduler (a Railway cron trigger, or an in-process interval) is real,
  separate future work.
- **GA4 is the only provider with a real data-sync handler.** Xero,
  HubSpot, Mailchimp, Meta, and Instagram have real, registered *auth*
  configs but no `DATA_SYNC_HANDLERS` entry yet — they'll connect and
  store tokens fine, they just have nothing to report until someone
  builds their fetch function and metric mapper.
- **Facebook and Instagram are two separate configs, not one.** Instagram
  uses Meta's newer "Instagram Business Login" product (`providers/instagram.ts`)
  to sign in directly, rather than riding on a linked Facebook Page — a
  different flow, different App ID/Secret, different scopes from
  `providers/meta.ts`'s Facebook Pages config, even though both live under
  the same Meta developer app. Neither has been exercised against a real
  app yet; verify scopes/endpoints against Meta's current docs first.
- **Stripe's OAuth ("Stripe Connect") is not the right tool for reading a
  tenant's own Stripe data** — it's designed for platforms connecting to
  *other people's* Stripe accounts, and requires Stripe's own platform
  approval. A restricted API key is the standard approach for "read our
  own account's data" instead; Stripe isn't in the registry for this
  reason, not because it was overlooked.
- None of Xero/HubSpot/Mailchimp/Meta's configs have been exercised against
  a real developer app yet — scopes and endpoints are correct as of when
  this was written, but verify against current provider docs before
  assuming they're exactly right.
