import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { onboardingProgress } from '../db/schema.js';

const STEP_ORDER = ['profile', 'adminActivated', 'team', 'integrations', 'modules', 'setup'] as const;
export type OnboardingStep = Exclude<(typeof STEP_ORDER)[number], 'adminActivated'>;

const STEP_COLUMN: Record<(typeof STEP_ORDER)[number], keyof typeof onboardingProgress.$inferSelect> = {
  profile: 'profileCompletedAt',
  adminActivated: 'adminActivatedAt',
  team: 'teamInvitedAt',
  integrations: 'integrationsConnectedAt',
  modules: 'modulesSelectedAt',
  setup: 'setupCompletedAt',
};

function computeCurrentStep(row: typeof onboardingProgress.$inferSelect): (typeof STEP_ORDER)[number] | null {
  for (const step of STEP_ORDER) {
    if (!row[STEP_COLUMN[step]]) return step;
  }
  return null; // every step complete
}

export async function getOnboardingProgress(tenantId: string) {
  const [row] = await db.select().from(onboardingProgress).where(eq(onboardingProgress.tenantId, tenantId));
  if (!row) return null;
  const currentStep = computeCurrentStep(row);
  return { progress: row, currentStep, isComplete: currentStep === null };
}

export async function completeOnboardingStep(tenantId: string, step: OnboardingStep) {
  const column = STEP_COLUMN[step];
  const [row] = await db
    .update(onboardingProgress)
    .set({ [column]: new Date(), updatedAt: new Date() })
    .where(eq(onboardingProgress.tenantId, tenantId))
    .returning();
  if (!row) return null;
  const currentStep = computeCurrentStep(row);
  return { progress: row, currentStep, isComplete: currentStep === null };
}
