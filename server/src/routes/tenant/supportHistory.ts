import { asyncRouter } from '../../utils/asyncRouter.js';
import { listSupportSessionsForTenant } from '../../services/supportSessionService.js';
import { listSupportSessionActivity } from '../../services/activityLogService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const sessions = await listSupportSessionsForTenant(req.tenantId!);
  res.json({ sessions });
});

router.get('/:sessionId/activity', async (req, res) => {
  const activity = await listSupportSessionActivity(req.params.sessionId, req.tenantId!);
  res.json({ activity });
});

export default router;
