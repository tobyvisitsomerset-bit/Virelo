import { asyncRouter } from '../../utils/asyncRouter.js';
import { completeOnboardingStep, getOnboardingProgress, type OnboardingStep } from '../../services/onboardingService.js';
import { logActivity } from '../../services/activityLogService.js';
import { requireRole } from '../../middleware/requireRole.js';

const VALID_STEPS: OnboardingStep[] = ['profile', 'team', 'integrations', 'modules', 'setup'];

const router = asyncRouter();

router.get('/', async (req, res) => {
  const result = await getOnboardingProgress(req.tenantId!);
  if (!result) {
    res.status(404).json({ error: 'Onboarding progress not found' });
    return;
  }
  res.json(result);
});

router.put('/:step', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const step = req.params.step as OnboardingStep;
  if (!VALID_STEPS.includes(step)) {
    res.status(400).json({ error: 'Unknown onboarding step' });
    return;
  }

  const result = await completeOnboardingStep(req.tenantId!, step);
  if (!result) {
    res.status(404).json({ error: 'Onboarding progress not found' });
    return;
  }

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'onboarding.step_completed',
    entityType: 'onboarding_progress',
    entityId: req.tenantId!,
    metadata: { step },
  });

  res.json(result);
});

export default router;
