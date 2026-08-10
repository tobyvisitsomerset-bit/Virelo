import { asyncRouter } from '../../utils/asyncRouter.js';
import { verifyOAuthState } from '../../utils/oauthState.js';
import { exchangeCode } from '../../integrations/oauthEngine.js';
import { getOAuthProviderConfig } from '../../integrations/registry.js';
import { storeOAuthTokens } from '../../services/integrationService.js';
import { runSync } from '../../integrations/sync.js';
import { logActivity } from '../../services/activityLogService.js';
import { config } from '../../config.js';
import type { IntegrationProviderKey } from '../../constants/integrationProviders.js';

const router = asyncRouter();

// Public — the provider redirects the browser here directly, so this can't
// depend on requireAuth/requireTenantScope. Trust is established entirely
// by the signed `state` param (see utils/oauthState.ts), which is the only
// source of truth for which tenant this connection belongs to — this is
// what makes the callback safely provider-agnostic: whichever provider
// config the state names is the one whose token-exchange runs, and the
// tenant it credits is the one signed into the state, never anything from
// the request itself.
router.get('/callback/:provider', async (req, res) => {
  const provider = req.params.provider;
  const redirectBase = `${config.appUrl}/tenant/integrations`;

  if (req.query.error) {
    res.redirect(`${redirectBase}?integration_error=${encodeURIComponent(String(req.query.error))}`);
    return;
  }

  const state = await verifyOAuthState(typeof req.query.state === 'string' ? req.query.state : undefined);
  if (!state || state.provider !== provider) {
    res.redirect(`${redirectBase}?integration_error=invalid_state`);
    return;
  }

  const code = typeof req.query.code === 'string' ? req.query.code : undefined;
  if (!code) {
    res.redirect(`${redirectBase}?integration_error=missing_code`);
    return;
  }

  const providerConfig = getOAuthProviderConfig(provider);
  if (!providerConfig) {
    res.redirect(`${redirectBase}?integration_error=unsupported_provider`);
    return;
  }

  const tokens = await exchangeCode(providerConfig, code);
  const accountLabel = providerConfig.fetchAccountLabel ? await providerConfig.fetchAccountLabel(tokens.accessToken) : null;

  await storeOAuthTokens({
    tenantId: state.tenantId,
    provider: provider as IntegrationProviderKey,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: tokens.expiresAt,
    scopes: providerConfig.scopes.join(' '),
    accountLabel,
    userId: state.userId,
  });

  await logActivity({
    tenantId: state.tenantId,
    actorUserId: state.userId,
    actorRole: state.userRole,
    action: 'integration.connected',
    entityType: 'integration',
    entityId: provider,
    metadata: { via: 'oauth', accountLabel },
  });

  // Best-effort — a fresh connection should show real numbers immediately
  // rather than waiting for the first manual "Sync now". A failure here
  // shouldn't block the connect itself; it just leaves lastSyncStatus
  // reflecting the failure for the integration detail page to surface.
  await runSync(state.tenantId, provider);

  res.redirect(`${redirectBase}?connected=${provider}`);
});

export default router;
