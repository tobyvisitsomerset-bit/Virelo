import { Router } from 'express';
import { listPlans } from '../../services/subscriptionService.js';

const router = Router();

router.get('/', async (_req, res) => {
  const plans = await listPlans();
  res.json({ plans });
});

export default router;
