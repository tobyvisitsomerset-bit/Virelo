import { asyncRouter } from '../../../utils/asyncRouter.js';
import { requireRole } from '../../../middleware/requireRole.js';
import { logActivity } from '../../../services/activityLogService.js';
import { listTiers, createTier, updateTier, deleteTier } from '../../../services/crmTierService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const tiers = await listTiers(req.tenantId!);
  res.json({ tiers });
});

router.post('/', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const tier = await createTier(req.tenantId!, req.body);
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.tier_created',
    entityType: 'crm_tier',
    entityId: tier.id,
  });
  res.status(201).json({ tier });
});

router.put('/:tierId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const tier = await updateTier(req.tenantId!, req.params.tierId, req.body);
  if (!tier) {
    res.status(404).json({ error: 'Tier not found' });
    return;
  }
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.tier_updated',
    entityType: 'crm_tier',
    entityId: tier.id,
  });
  res.json({ tier });
});

router.delete('/:tierId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const result = await deleteTier(req.tenantId!, req.params.tierId);
  if (!result.ok) {
    res.status(409).json({ error: 'This tier is still assigned to one or more contacts' });
    return;
  }
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.tier_deleted',
    entityType: 'crm_tier',
    entityId: req.params.tierId,
  });
  res.json({ ok: true });
});

export default router;
