import { Router } from 'express';
import { listActivityForTenant } from '../../services/activityLogService.js';

const router = Router();

router.get('/', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const offset = Number(req.query.offset) || 0;
  const logs = await listActivityForTenant(req.tenantId!, limit, offset);
  res.json({ logs });
});

export default router;
