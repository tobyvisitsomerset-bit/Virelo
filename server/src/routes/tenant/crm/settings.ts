import { asyncRouter } from '../../../utils/asyncRouter.js';
import { requireRole } from '../../../middleware/requireRole.js';
import { getCrmSettings, updateCrmSettings } from '../../../services/crmSettingsService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const settings = await getCrmSettings(req.tenantId!);
  res.json({ settings });
});

router.put('/', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const settings = await updateCrmSettings(req.tenantId!, req.body);
  res.json({ settings });
});

export default router;
