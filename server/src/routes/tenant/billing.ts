import { asyncRouter } from '../../utils/asyncRouter.js';
import { getSubscriptionForTenant } from '../../services/subscriptionService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const subscription = await getSubscriptionForTenant(req.tenantId!);
  res.json({ subscription });
});

export default router;
