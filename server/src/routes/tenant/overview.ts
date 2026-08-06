import { asyncRouter } from '../../utils/asyncRouter.js';
import { getTenantById } from '../../services/tenantService.js';
import { countUsersByTenant } from '../../services/userService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const [tenant, userCount] = await Promise.all([getTenantById(req.tenantId!), countUsersByTenant(req.tenantId!)]);
  res.json({ tenant, userCount });
});

export default router;
