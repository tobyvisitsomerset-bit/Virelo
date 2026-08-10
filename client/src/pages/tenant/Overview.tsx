import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type IntegrationStatus, type Tenant } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { Button } from '../../components/Button.tsx';
import { CheckIcon, GearIcon } from '../../components/icons.tsx';
import { groupByCategory } from '../../lib/integrationCategories.ts';
import { getWeeklyTrend, MOCK_INTEGRATION_DATA, RECOMMENDED_ACTION_COPY } from '../../content/mockIntegrationData.ts';
import { useAuth } from '../../lib/auth.tsx';

const TONE_DOT: Record<'emerald' | 'amber' | 'red', string> = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
};

const TONE_TEXT: Record<'emerald' | 'amber' | 'red', string> = {
  emerald: 'text-emerald-600',
  amber: 'text-amber-600',
  red: 'text-red-600',
};

const EXECUTIVE_SUMMARY_WIDGET = 'executive_summary';
const integrationWidgetKey = (provider: string) => `integration:${provider}`;

export default function Overview() {
  const { user } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [userCount, setUserCount] = useState(0);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [hiddenWidgets, setHiddenWidgets] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [customizing, setCustomizing] = useState(false);
  const [pendingHidden, setPendingHidden] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.tenantOverview(), api.tenantIntegrations(), api.dashboardPreferences()])
      .then(([overview, integrationsResult, prefs]) => {
        setTenant(overview.tenant);
        setUserCount(overview.userCount);
        setIntegrations(integrationsResult.integrations);
        setHiddenWidgets(prefs.hiddenWidgets);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-ink-400">Loading…</div>;
  }

  // `connected` (unfiltered) is what the customize panel offers to
  // show/hide; `visibleConnected` is what actually renders below, on both
  // the executive summary and the category grid, once the viewer's own
  // hidden-widget choices are applied.
  const connected = integrations.filter((integration) => integration.status === 'connected');
  const visibleConnected = connected.filter((integration) => !hiddenWidgets.includes(integrationWidgetKey(integration.provider)));

  // Executive summary: one row per visible connected integration that has
  // mock trend data, with a week-over-week trend derived from it.
  const summaryRows = visibleConnected
    .map((integration) => {
      const trend = getWeeklyTrend(integration.provider);
      const stats = MOCK_INTEGRATION_DATA[integration.provider];
      if (!trend || !stats) return null;
      return { integration, trend, headline: stats[0] };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  const recommendedActions = summaryRows
    .filter((row) => row.trend.tone !== 'emerald')
    .map((row) => RECOMMENDED_ACTION_COPY[row.integration.provider])
    .filter((copy): copy is string => Boolean(copy));

  const showExecutiveSummary = summaryRows.length > 0 && !hiddenWidgets.includes(EXECUTIVE_SUMMARY_WIDGET);

  const connectedByCategory = groupByCategory(visibleConnected);

  function openCustomize() {
    setPendingHidden(new Set(hiddenWidgets));
    setCustomizing(true);
  }

  function togglePending(key: string) {
    setPendingHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function saveCustomization() {
    setSaving(true);
    try {
      const next = Array.from(pendingHidden);
      const result = await api.updateDashboardPreferences(next);
      setHiddenWidgets(result.hiddenWidgets);
      setCustomizing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Overview</h1>
          <p className="mt-1 text-sm text-ink-500">Welcome back, {user?.name}.</p>
        </div>
        {(summaryRows.length > 0 || connected.length > 0) && !customizing && (
          <Button size="md" variant="ghost" onClick={openCustomize}>
            <GearIcon className="h-4 w-4" />
            Customize
          </Button>
        )}
      </div>

      {customizing && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink-900">Customize your dashboard</p>
              <p className="text-xs text-ink-400">Choose which widgets appear on your Overview. This only affects your own view.</p>
            </div>
            <div className="flex gap-2">
              <Button size="md" variant="ghost" onClick={() => setCustomizing(false)} disabled={saving}>
                Cancel
              </Button>
              <Button size="md" onClick={saveCustomization} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            {summaryRows.length > 0 && (
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-ink-100 px-4 py-3 hover:bg-ink-50">
                <Checkbox checked={!pendingHidden.has(EXECUTIVE_SUMMARY_WIDGET)} onChange={() => togglePending(EXECUTIVE_SUMMARY_WIDGET)} />
                <span className="text-sm font-medium text-ink-900">Executive summary</span>
              </label>
            )}

            {connected.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Connected services</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {connected.map((integration) => {
                    const key = integrationWidgetKey(integration.provider);
                    return (
                      <label key={key} className="flex cursor-pointer items-center gap-3 rounded-lg border border-ink-100 px-4 py-3 hover:bg-ink-50">
                        <Checkbox checked={!pendingHidden.has(key)} onChange={() => togglePending(key)} />
                        <BrandIcon name={integration.name} slug={integration.iconSlug} size="sm" />
                        <span className="text-sm font-medium text-ink-900">{integration.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Business</p>
          <p className="mt-2 text-lg font-semibold text-ink-900">{tenant?.name}</p>
          {tenant && (
            <div className="mt-3">
              <StatusBadge status={tenant.status} />
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Team members</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">{userCount}</p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Industry</p>
          <p className="mt-2 text-lg font-semibold text-ink-900">{tenant?.industry || '—'}</p>
        </div>
      </div>

      {/* Executive summary — week-over-week trend per connected integration,
          derived from the same mock data used elsewhere (clearly labelled
          as sample data, same convention as the integration detail pages). */}
      {showExecutiveSummary && (
        <div className="mt-8 rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <div>
              <p className="text-sm font-semibold text-ink-900">Executive summary</p>
              <p className="text-xs text-ink-400">This week vs. last week</p>
            </div>
            <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-medium text-ink-500">Sample data</span>
          </div>
          <div className="divide-y divide-ink-100">
            {summaryRows.map(({ integration, trend, headline }) => (
              <div key={integration.provider} className="flex items-center justify-between gap-4 px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${TONE_DOT[trend.tone]}`} />
                  <BrandIcon name={integration.name} slug={integration.iconSlug} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-ink-900">{integration.name}</p>
                    <p className="text-xs text-ink-400">{headline.label}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-ink-900">{headline.value}</p>
                  <p className={`text-xs font-medium ${TONE_TEXT[trend.tone]}`}>
                    {trend.percentChange >= 0 ? '+' : ''}
                    {trend.percentChange.toFixed(0)}%
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-ink-100 px-6 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Recommended actions</p>
            {recommendedActions.length > 0 ? (
              <ul className="mt-2 flex flex-col gap-1.5">
                {recommendedActions.map((action) => (
                  <li key={action} className="flex items-start gap-2 text-sm text-ink-700">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    {action}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink-500">Everything's trending well this week — nothing needs your attention.</p>
            )}
          </div>
        </div>
      )}

      {/* Dynamic — a category only appears once at least one of its
          integrations is connected (and not hidden by the viewer's own
          customization), so nobody sees empty sections. */}
      {connectedByCategory.length > 0 && (
        <div className="mt-8 flex flex-col gap-8">
          {connectedByCategory.map(([category, items]) => (
            <div key={category}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">{category}</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((integration) => (
                  <Link
                    key={integration.provider}
                    to={`/tenant/integrations/${integration.provider}`}
                    className="block rounded-2xl border border-ink-100 bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
                  >
                    <div className="flex items-center gap-3">
                      <BrandIcon name={integration.name} slug={integration.iconSlug} />
                      <div>
                        <p className="text-sm font-semibold text-ink-900">{integration.name}</p>
                        {integration.accountLabel && <p className="text-xs text-ink-400">{integration.accountLabel}</p>}
                      </div>
                    </div>
                    {MOCK_INTEGRATION_DATA[integration.provider] && (
                      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ink-100 pt-4">
                        {MOCK_INTEGRATION_DATA[integration.provider].map((stat) => (
                          <div key={stat.label}>
                            <p className="text-sm font-bold text-ink-900">{stat.value}</p>
                            <p className="text-[10px] text-ink-500">{stat.label}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="mt-3 text-xs font-medium text-brand-600">View details →</p>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-dashed border-ink-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-ink-700">
          {connected.length > 0 ? 'More modules are on the way' : 'Connect your first service to see it here'}
        </p>
        <p className="mt-1 text-sm text-ink-400">
          {connected.length > 0
            ? 'Full analytics, CRM, and reporting modules will appear here as they become available.'
            : 'Once you connect an integration, its category will show up right here on Overview.'}
        </p>
        <Link to="/tenant/integrations" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
          Go to Integrations →
        </Link>
      </div>
    </div>
  );
}

function Checkbox({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onChange}
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
        checked ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-300 bg-white'
      }`}
    >
      {checked && <CheckIcon className="h-3 w-3" />}
    </button>
  );
}
