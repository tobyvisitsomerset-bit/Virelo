import { asyncRouter } from '../../utils/asyncRouter.js';
import {
  connectIntegration,
  disconnectIntegration,
  getValidGoogleAccessToken,
  listIntegrationsForTenant,
} from '../../services/integrationService.js';
import { buildGoogleAuthUrl, fetchGa4AccountSummaries } from '../../services/googleOAuthService.js';
import { INTEGRATION_PROVIDERS, type IntegrationProviderKey } from '../../constants/integrationProviders.js';
import { logActivity } from '../../services/activityLogService.js';
import { requireRole } from '../../middleware/requireRole.js';
import { signOAuthState } from '../../utils/oauthState.js';
import { config } from '../../config.js';

const VALID_PROVIDERS = new Set(INTEGRATION_PROVIDERS.map((p) => p.key));

const router = asyncRouter();

router.get('/', async (req, res) => {
  const integrations = await listIntegrationsForTenant(req.tenantId!);
  res.json({ integrations });
});

// Full browser navigation, not a fetch — the client links straight to
// this URL so the redirect chain (Virelo -> Google consent -> Virelo
// callback) happens as normal top-level navigation.
router.get('/:provider/oauth/start', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const provider = req.params.provider;
  if (provider !== 'ga4') {
    res.status(400).json({ error: 'This provider does not support OAuth connect yet' });
    return;
  }
  if (!config.googleOAuthClientId || !config.googleOAuthClientSecret) {
    res.status(503).json({ error: 'Google OAuth is not configured on this server yet' });
    return;
  }

  const state = await signOAuthState({ tenantId: req.tenantId!, userId: req.user!.id, userRole: req.user!.role, provider });
  res.redirect(buildGoogleAuthUrl(state));
});

router.get('/:provider/test', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const provider = req.params.provider as IntegrationProviderKey;
  if (provider !== 'ga4') {
    res.status(400).json({ error: 'No live test available for this provider' });
    return;
  }
  const accessToken = await getValidGoogleAccessToken(req.tenantId!, provider);
  if (!accessToken) {
    res.status(409).json({ error: 'Not connected' });
    return;
  }
  const summary = await fetchGa4AccountSummaries(accessToken);
  res.json({ ok: true, summary });
});

router.post('/:provider/connect', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const provider = req.params.provider as IntegrationProviderKey;
  if (!VALID_PROVIDERS.has(provider)) {
    res.status(400).json({ error: 'Unknown provider' });
    return;
  }

  await connectIntegration(req.tenantId!, provider, req.user!.id);

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'integration.connected',
    entityType: 'integration',
    entityId: provider,
  });

  res.json({ ok: true });
});

router.post('/:provider/disconnect', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const provider = req.params.provider as IntegrationProviderKey;
  if (!VALID_PROVIDERS.has(provider)) {
    res.status(400).json({ error: 'Unknown provider' });
    return;
  }

  await disconnectIntegration(req.tenantId!, provider);

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'integration.disconnected',
    entityType: 'integration',
    entityId: provider,
  });

  res.json({ ok: true });
});

export default router;
