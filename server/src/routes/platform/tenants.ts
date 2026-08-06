import { Router } from 'express';
import { getTenantById, listTenants } from '../../services/tenantService.js';
import { assignPlanToTenant, getSubscriptionForTenant } from '../../services/subscriptionService.js';
import { logActivity } from '../../services/activityLogService.js';

const router = Router();

router.get('/', async (_req, res) => {
  const tenants = await listTenants();
  res.json({ tenants });
});

router.get('/:id', async (req, res) => {
  const tenant = await getTenantById(req.params.id);
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }
  res.json({ tenant });
});

router.get('/:id/subscription', async (req, res) => {
  const subscription = await getSubscriptionForTenant(req.params.id);
  res.json({ subscription });
});

router.post('/:id/subscription', async (req, res) => {
  const { planId } = req.body || {};
  if (!planId) {
    res.status(400).json({ error: 'planId is required' });
    return;
  }
  const tenant = await getTenantById(req.params.id);
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  const subscription = await assignPlanToTenant(req.params.id, planId);

  await logActivity({
    tenantId: req.params.id,
    actorUserId: req.user!.id,
    actorRole: 'platform_owner',
    action: 'tenant.plan_assigned',
    entityType: 'tenant_subscription',
    entityId: subscription.id,
    metadata: { planId },
  });

  res.json({ ok: true, subscription });
});

export default router;
