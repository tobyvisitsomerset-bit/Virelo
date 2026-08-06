import { asyncRouter } from '../../utils/asyncRouter.js';
import { listPlans } from '../../services/subscriptionService.js';

const router = asyncRouter();

router.get('/', async (_req, res) => {
  const plans = await listPlans();
  res.json({ plans });
});

export default router;
