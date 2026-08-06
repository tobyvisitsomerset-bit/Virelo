import { useEffect, useState } from 'react';
import { api, type TenantSubscription } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';

function formatPrice(cents: number, period: string) {
  if (period === 'custom') return 'Custom';
  return `£${(cents / 100).toFixed(0)}/${period === 'monthly' ? 'month' : period}`;
}

export default function Billing() {
  const [subscription, setSubscription] = useState<TenantSubscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .tenantBilling()
      .then((result) => setSubscription(result.subscription))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Billing</h1>
      <p className="mt-1 text-sm text-ink-500">Your current plan and billing period.</p>

      {!subscription ? (
        <div className="mt-6 rounded-2xl border border-dashed border-ink-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-ink-700">No plan assigned yet</p>
          <p className="mt-1 text-sm text-ink-400">Your Virelo account team will assign a plan during onboarding.</p>
        </div>
      ) : (
        <div className="mt-6 max-w-lg rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-semibold text-ink-900">{subscription.plan.name}</p>
              <p className="mt-1 text-2xl font-bold text-ink-900">{formatPrice(subscription.plan.priceCents, subscription.plan.billingPeriod)}</p>
            </div>
            <StatusBadge status={subscription.status} />
          </div>

          {subscription.currentPeriodEnd && (
            <p className="mt-4 text-sm text-ink-500">
              Current period renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
            </p>
          )}

          <ul className="mt-6 flex flex-col gap-2">
            {subscription.plan.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm text-ink-600">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
