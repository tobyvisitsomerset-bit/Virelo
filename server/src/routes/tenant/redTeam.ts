import { asyncRouter } from '../../utils/asyncRouter.js';
import { requireModuleEnabled } from '../../middleware/requireModuleEnabled.js';
import { logActivity } from '../../services/activityLogService.js';
import { isRedTeamEnabled, runRedTeamReview, saveReview, listReviews, getReview, deleteReview, SPECIALIST_MODES } from '../../services/redTeamService.js';

const router = asyncRouter();
router.use(requireModuleEnabled('red_team'));

router.get('/status', (req, res) => {
  res.json({ enabled: isRedTeamEnabled() });
});

router.post('/review', async (req, res) => {
  const { content, mode, level } = req.body || {};
  if (!content || typeof content !== 'string' || !content.trim()) {
    res.status(400).json({ error: 'Content to review is required.' });
    return;
  }
  const resolvedMode = typeof mode === 'string' && SPECIALIST_MODES[mode] ? mode : null;
  const resolvedLevel = Number(level) >= 1 && Number(level) <= 5 ? Number(level) : 3;

  const result = await runRedTeamReview(content.trim(), resolvedMode ?? undefined, resolvedLevel);
  if (!result.ok) {
    res.status(503).json({ error: result.error });
    return;
  }

  const saved = await saveReview(req.tenantId!, { content: content.trim(), mode: resolvedMode, level: resolvedLevel, review: result.review, createdBy: req.user!.id });

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'red_team.review_run',
    entityType: 'red_team_review',
    entityId: saved.id,
    metadata: { mode: resolvedMode, level: resolvedLevel },
  });

  res.status(201).json({ review: result.review, id: saved.id });
});

router.get('/history', async (req, res) => {
  const reviews = await listReviews(req.tenantId!);
  res.json({ reviews });
});

router.get('/history/:id', async (req, res) => {
  const review = await getReview(req.tenantId!, req.params.id);
  if (!review) {
    res.status(404).json({ error: 'Review not found' });
    return;
  }
  res.json({ review });
});

router.delete('/history/:id', async (req, res) => {
  await deleteReview(req.tenantId!, req.params.id);
  res.json({ ok: true });
});

export default router;
