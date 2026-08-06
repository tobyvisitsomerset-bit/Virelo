import { asyncRouter } from '../../utils/asyncRouter.js';
import { connectIntegration, disconnectIntegration, listIntegrationsForTenant } from '../../services/integrationService.js';
import { INTEGRATION_PROVIDERS, type IntegrationProviderKey } from '../../constants/integrationProviders.js';
import { logActivity } from '../../services/activityLogService.js';
import { requireRole } from '../../middleware/requireRole.js';

const VALID_PROVIDERS = new Set(INTEGRATION_PROVIDERS.map((p) => p.key));

const router = asyncRouter();

router.get('/', async (req, res) => {
  const integrations = await listIntegrationsForTenant(req.tenantId!);
  res.json({ integrations });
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
