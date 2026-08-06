import { asyncRouter } from '../../utils/asyncRouter.js';
import { listAllActivity } from '../../services/activityLogService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const offset = Number(req.query.offset) || 0;
  const logs = await listAllActivity(limit, offset);
  res.json({ logs });
});

export default router;
