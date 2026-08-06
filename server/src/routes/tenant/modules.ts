import { asyncRouter } from '../../utils/asyncRouter.js';
import { listModulesForTenant, setModuleEnabled } from '../../services/moduleService.js';
import { logActivity } from '../../services/activityLogService.js';
import { requireRole } from '../../middleware/requireRole.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const modules = await listModulesForTenant(req.tenantId!);
  res.json({ modules });
});

router.put('/:moduleId/toggle', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const { enabled } = req.body || {};
  const row = await setModuleEnabled(req.tenantId!, req.params.moduleId, Boolean(enabled), req.user!.id);

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: enabled ? 'module.enabled' : 'module.disabled',
    entityType: 'module',
    entityId: req.params.moduleId,
  });

  res.json({ ok: true, assignment: row });
});

export default router;
