import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type OnboardingResult, type OnboardingStep } from '../../lib/api.ts';
import { Button } from '../../components/Button.tsx';
import { CheckIcon } from '../../components/icons.tsx';
import { useAuth } from '../../lib/auth.tsx';

const steps: { key: OnboardingStep; title: string; description: string; cta?: { label: string; to: string } }[] = [
  { key: 'profile', title: 'Complete your company profile', description: 'Confirm your business details are accurate.', cta: { label: 'Go to business settings', to: '/tenant/settings' } },
  { key: 'team', title: 'Invite your team', description: 'Bring your colleagues onto Virelo.', cta: { label: 'Go to users', to: '/tenant/users' } },
  { key: 'integrations', title: 'Connect integrations', description: 'Integrations are coming soon — you can skip this for now.' },
  { key: 'modules', title: 'Choose your modules', description: 'Business modules are coming soon — you can skip this for now.' },
  { key: 'setup', title: 'Finish setup', description: 'Wrap up onboarding once everything above is in place.' },
];

function stepCompletedAt(progress: OnboardingResult['progress'], key: OnboardingStep): string | null {
  const map: Record<OnboardingStep, keyof typeof progress> = {
    profile: 'profileCompletedAt',
    team: 'teamInvitedAt',
    integrations: 'integrationsConnectedAt',
    modules: 'modulesSelectedAt',
    setup: 'setupCompletedAt',
  };
  return progress[map[key]] as string | null;
}

export default function Onboarding() {
  const { user } = useAuth();
  const [result, setResult] = useState<OnboardingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyStep, setBusyStep] = useState<OnboardingStep | null>(null);

  const load = useCallback(async () => {
    const data = await api.onboardingProgress();
    setResult(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markComplete(step: OnboardingStep) {
    setBusyStep(step);
    try {
      const data = await api.completeOnboardingStep(step);
      setResult(data);
    } finally {
      setBusyStep(null);
    }
  }

  if (loading || !result) {
    return <div className="p-8 text-ink-400">Loading…</div>;
  }

  const canEdit = user?.role === 'tenant_admin';

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Onboarding</h1>
      <p className="mt-1 text-sm text-ink-500">
        {result.isComplete ? 'Setup is complete — welcome to Virelo.' : "Let's get your organisation fully set up."}
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {steps.map((step) => {
          const completedAt = stepCompletedAt(result.progress, step.key);
          const isCurrent = result.currentStep === step.key;
          return (
            <div
              key={step.key}
              className={`flex items-center justify-between gap-4 rounded-2xl border bg-white p-5 shadow-card ${
                isCurrent ? 'border-brand-300' : 'border-ink-100'
              }`}
            >
              <div className="flex items-center gap-4">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    completedAt ? 'bg-emerald-500 text-white' : 'bg-ink-100 text-ink-400'
                  }`}
                >
                  {completedAt ? <CheckIcon className="h-4 w-4" /> : null}
                </span>
                <div>
                  <p className="font-semibold text-ink-900">{step.title}</p>
                  <p className="text-sm text-ink-500">{step.description}</p>
                </div>
              </div>

              {!completedAt && canEdit && (
                <div className="flex shrink-0 items-center gap-2">
                  {step.cta && (
                    <Link to={step.cta.to} className="text-sm font-medium text-brand-600 hover:text-brand-700">
                      {step.cta.label}
                    </Link>
                  )}
                  <Button size="md" variant="ghost" disabled={busyStep === step.key} onClick={() => markComplete(step.key)} className="!px-3 !py-1.5 !text-xs">
                    Mark complete
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
