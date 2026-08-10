import { asyncRouter } from '../../utils/asyncRouter.js';
import { connectIntegration, disconnectIntegration, listIntegrationsForTenant } from '../../services/integrationService.js';
import { INTEGRATION_PROVIDERS, type IntegrationProviderKey } from '../../constants/integrationProviders.js';
import { logActivity } from '../../services/activityLogService.js';
import { requireRole } from '../../middleware/requireRole.js';
import { signOAuthState } from '../../utils/oauthState.js';
import { buildAuthUrl } from '../../integrations/oauthEngine.js';
import { getOAuthProviderConfig, credentialsConfigured } from '../../integrations/registry.js';
import { runSync } from '../../integrations/sync.js';

const VALID_PROVIDERS = new Set(INTEGRATION_PROVIDERS.map((p) => p.key));

const router = asyncRouter();

router.get('/', async (req, res) => {
  const integrations = await listIntegrationsForTenant(req.tenantId!);
  res.json({ integrations });
});

// Full browser navigation, not a fetch — the client links straight to this
// URL so the redirect chain (Virelo -> provider consent -> Virelo callback)
// happens as normal top-level navigation. Same route handles both a first
// connect and a "Reconnect" click on an expired/errored integration —
// re-running the OAuth handshake and re-storing tokens covers both.
router.get('/:provider/oauth/start', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const provider = req.params.provider;
  const providerConfig = getOAuthProviderConfig(provider);
  if (!providerConfig) {
    res.status(400).json({ error: 'This provider does not support OAuth connect yet' });
    return;
  }
  if (!credentialsConfigured(providerConfig)) {
    res.status(503).json({ error: `${providerConfig.name} is not configured on this server yet` });
    return;
  }

  const state = await signOAuthState({ tenantId: req.tenantId!, userId: req.user!.id, userRole: req.user!.role, provider });
  res.redirect(buildAuthUrl(providerConfig, state));
});

// Manually triggers a sync for an already-connected integration — used by
// the integration detail page's "Test connection" / "Sync now" action. Not
// on a schedule yet (see integrations/sync.ts).
router.get('/:provider/test', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const provider = req.params.provider;
  if (!getOAuthProviderConfig(provider)) {
    res.status(400).json({ error: 'No live sync available for this provider' });
    return;
  }

  const result = await runSync(req.tenantId!, provider);

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: result.ok ? 'integration.sync_succeeded' : 'integration.sync_failed',
    entityType: 'integration',
    entityId: provider,
    metadata: result.ok ? { metricCount: result.metrics.length } : { error: result.error },
  });

  if (!result.ok) {
    res.status(409).json({ error: result.error });
    return;
  }
  res.json({ ok: true, summary: { metrics: result.metrics } });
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
