import { asyncRouter } from '../../utils/asyncRouter.js';
import { getTenantById, updateTenantProfile } from '../../services/tenantService.js';
import { logActivity } from '../../services/activityLogService.js';
import { requireRole } from '../../middleware/requireRole.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const tenant = await getTenantById(req.tenantId!);
  res.json({ tenant });
});

router.put('/', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const { name, industry, website, employeeCount } = req.body || {};
  const tenant = await updateTenantProfile(req.tenantId!, { name, industry, website, employeeCount });
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'tenant.settings_updated',
    entityType: 'tenant',
    entityId: tenant.id,
  });

  res.json({ tenant });
});

export default router;
