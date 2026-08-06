import { asyncRouter } from '../../utils/asyncRouter.js';
import { verifyOAuthState } from '../../utils/oauthState.js';
import { exchangeGoogleCode, fetchGoogleAccountEmail } from '../../services/googleOAuthService.js';
import { storeOAuthTokens } from '../../services/integrationService.js';
import { logActivity } from '../../services/activityLogService.js';
import { config } from '../../config.js';

const router = asyncRouter();

// Public — Google redirects the browser here directly, so this can't
// depend on requireAuth/requireTenantScope. Trust is established entirely
// by the signed `state` param (see utils/oauthState.ts), which is the only
// source of truth for which tenant this connection belongs to.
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

  if (provider !== 'ga4') {
    res.redirect(`${redirectBase}?integration_error=unsupported_provider`);
    return;
  }

  const tokens = await exchangeGoogleCode(code);
  const accountEmail = await fetchGoogleAccountEmail(tokens.accessToken);

  await storeOAuthTokens({
    tenantId: state.tenantId,
    provider,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: tokens.expiresAt,
    scopes: 'https://www.googleapis.com/auth/analytics.readonly',
    accountLabel: accountEmail,
    userId: state.userId,
  });

  await logActivity({
    tenantId: state.tenantId,
    actorUserId: state.userId,
    actorRole: state.userRole,
    action: 'integration.connected',
    entityType: 'integration',
    entityId: provider,
    metadata: { via: 'oauth', accountLabel: accountEmail },
  });

  res.redirect(`${redirectBase}?connected=${provider}`);
});

export default router;
