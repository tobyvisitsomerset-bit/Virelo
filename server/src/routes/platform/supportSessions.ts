import { asyncRouter } from '../../utils/asyncRouter.js';
import {
  enterSupportSession,
  endSupportSession,
  listAllSupportSessions,
} from '../../services/supportSessionService.js';
import { listSupportSessionActivity, logActivity } from '../../services/activityLogService.js';
import { getTenantById } from '../../services/tenantService.js';
import { setSessionCookie, signSession } from '../../middleware/session.js';

const router = asyncRouter();

router.get('/', async (_req, res) => {
  const sessions = await listAllSupportSessions();
  res.json({ sessions });
});

router.get('/:id/activity', async (req, res) => {
  const activity = await listSupportSessionActivity(req.params.id);
  res.json({ activity });
});

router.post('/', async (req, res) => {
  const { tenantId, reason } = req.body || {};
  if (!tenantId || !reason || !String(reason).trim()) {
    res.status(400).json({ error: 'A tenant and a reason are required to enter Support Mode' });
    return;
  }

  const tenant = await getTenantById(tenantId);
  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  const session = await enterSupportSession(req.user!.id, tenantId, String(reason).trim());
  if (!session) {
    res.status(409).json({ error: 'You already have an active Support Mode session — end it before starting another' });
    return;
  }

  await logActivity({
    tenantId,
    actorUserId: req.user!.id,
    actorRole: 'platform_owner',
    supportSessionId: session.id,
    action: 'support_session.started',
    entityType: 'support_session',
    entityId: session.id,
    metadata: { reason: session.reason },
  });

  const token = await signSession({ uid: req.user!.id, supportSessionId: session.id });
  setSessionCookie(req, res, token);
  res.status(201).json({ ok: true, session });
});

router.post('/:id/end', async (req, res) => {
  const session = await endSupportSession(req.params.id, req.user!.id);
  if (!session) {
    res.status(404).json({ error: 'Active support session not found' });
    return;
  }

  await logActivity({
    tenantId: session.tenantId,
    actorUserId: req.user!.id,
    actorRole: 'platform_owner',
    supportSessionId: session.id,
    action: 'support_session.ended',
    entityType: 'support_session',
    entityId: session.id,
  });

  const token = await signSession({ uid: req.user!.id });
  setSessionCookie(req, res, token);
  res.json({ ok: true });
});

export default router;
