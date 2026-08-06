import { Router } from 'express';
import { getSubscriptionForTenant } from '../../services/subscriptionService.js';

const router = Router();

router.get('/', async (req, res) => {
  const subscription = await getSubscriptionForTenant(req.tenantId!);
  res.json({ subscription });
});

export default router;
