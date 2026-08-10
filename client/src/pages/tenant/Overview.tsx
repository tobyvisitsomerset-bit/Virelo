import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type ActivityLogEntry, type IntegrationStatus, type Tenant } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { Button } from '../../components/Button.tsx';
import { CheckIcon, GearIcon } from '../../components/icons.tsx';
import { groupByCategory, categorySlug } from '../../lib/integrationCategories.ts';
import { getDisplayStats, getWeeklyTrend, MOCK_INTEGRATION_DATA, RECOMMENDED_ACTION_COPY } from '../../content/mockIntegrationData.ts';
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

// Kept as 'executive_summary' internally even though the section is now
// labelled "Marketing performance" — this is the widget key already saved
// in existing users' dashboard_preferences rows; renaming it would silently
// un-hide the section for anyone who'd hidden it.
const MARKETING_SUMMARY_WIDGET = 'executive_summary';
const integrationWidgetKey = (provider: string) => `integration:${provider}`;

// Same formula and disclosed assumption as the public site's savings
// calculator (components/SavingsCalculator.tsx) — reused here with the
// tenant's real team size, but no way to know their actual hourly cost or
// manual-hours load, so those stay illustrative defaults. Framed as an
// estimate throughout, not a precise fact about this specific business.
const AUTOMATION_SAVINGS_RATE = 0.4;
const ASSUMED_HOURLY_COST = 20;
const ASSUMED_MANUAL_HOURS_PER_WEEK = 6;
const WEEKS_PER_YEAR = 52;

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(value);
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function prettifyAction(action: string): string {
  const [entity, verb] = action.split('.');
  const label = `${entity} ${verb ?? ''}`.replace(/_/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function Overview() {
  const { user } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [userCount, setUserCount] = useState(0);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [hiddenWidgets, setHiddenWidgets] = useState<string[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [customizing, setCustomizing] = useState(false);
  const [pendingHidden, setPendingHidden] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.tenantOverview(), api.tenantIntegrations(), api.dashboardPreferences(), api.tenantActivityLogs(5, 0)])
      .then(([overview, integrationsResult, prefs, activity]) => {
        setTenant(overview.tenant);
        setUserCount(overview.userCount);
        setIntegrations(integrationsResult.integrations);
        setHiddenWidgets(prefs.hiddenWidgets);
        setRecentActivity(activity.logs);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-ink-400">Loading…</div>;
  }

  // `connected` (unfiltered) is what the customize panel offers to
  // show/hide; `visibleConnected` is what actually renders below, on both
  // the marketing performance summary and the toolkit category grid, once
  // the viewer's own hidden-widget choices are applied.
  const connected = integrations.filter((integration) => integration.status === 'connected');
  const visibleConnected = connected.filter((integration) => !hiddenWidgets.includes(integrationWidgetKey(integration.provider)));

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

  const showMarketingSummary = summaryRows.length > 0 && !hiddenWidgets.includes(MARKETING_SUMMARY_WIDGET);
  const connectedByCategory = groupByCategory(visibleConnected);

  // Business Health Score — not AI-generated, a simple weighted average of
  // each connected integration's week-over-week trend tone (see
  // getWeeklyTrend in content/mockIntegrationData.ts). Rule-based, on the
  // record as such rather than dressed up as something smarter than it is.
  const toneScore: Record<'emerald' | 'amber' | 'red', number> = { emerald: 100, amber: 60, red: 20 };
  const healthScore =
    summaryRows.length > 0 ? Math.round(summaryRows.reduce((sum, row) => sum + toneScore[row.trend.tone], 0) / summaryRows.length) : null;
  const healthTone: 'emerald' | 'amber' | 'red' = healthScore === null ? 'amber' : healthScore >= 80 ? 'emerald' : healthScore >= 50 ? 'amber' : 'red';
  const healthLabel = healthScore === null ? 'Not enough data yet' : healthScore >= 80 ? 'Excellent' : healthScore >= 50 ? 'Good, room to improve' : 'Needs attention';

  // Biggest movers first, positive or negative — this is "what happened",
  // separate from "what to do about it" (recommended actions above/below).
  const insights = [...summaryRows]
    .sort((a, b) => Math.abs(b.trend.percentChange) - Math.abs(a.trend.percentChange))
    .slice(0, 4)
    .map((row) => ({
      text: `${row.integration.name} ${row.trend.percentChange >= 0 ? 'up' : 'down'} ${Math.abs(row.trend.percentChange).toFixed(0)}% this week`,
      tone: row.trend.tone,
    }));

  const weeklyHoursSaved = userCount * ASSUMED_MANUAL_HOURS_PER_WEEK * AUTOMATION_SAVINGS_RATE;
  const annualHoursSaved = weeklyHoursSaved * WEEKS_PER_YEAR;
  const annualCostSaved = annualHoursSaved * ASSUMED_HOURLY_COST;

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
                <Checkbox checked={!pendingHidden.has(MARKETING_SUMMARY_WIDGET)} onChange={() => togglePending(MARKETING_SUMMARY_WIDGET)} />
                <span className="text-sm font-medium text-ink-900">Marketing performance</span>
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

      {/* Business Health Score + Insights — rule-based from real (if mock)
          weekly trend data, not AI-generated. Answers "what is happening in
          my business" and "what has improved" at a glance. */}
      {summaryRows.length > 0 && (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Business health score</p>
            <div className="mt-3 flex items-center gap-4">
              <p className={`text-4xl font-bold ${TONE_TEXT[healthTone]}`}>{healthScore}</p>
              <div>
                <p className={`text-sm font-semibold ${TONE_TEXT[healthTone]}`}>{healthLabel}</p>
                <p className="text-xs text-ink-400">Based on this week's trend across your connected tools</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Insights</p>
            <ul className="mt-3 flex flex-col gap-2">
              {insights.map((insight) => (
                <li key={insight.text} className="flex items-center gap-2 text-sm text-ink-700">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[insight.tone]}`} />
                  {insight.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Estimated time & cost saved — same formula/disclosure as the
          public savings calculator, using the tenant's real team size. */}
      {userCount > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Estimated time saved (per year)</p>
            <p className="mt-2 text-3xl font-bold text-ink-900">{Math.round(annualHoursSaved).toLocaleString()} hrs</p>
            <p className="mt-1 text-xs text-ink-400">Estimate — assumes ~40% of manual admin time is automated</p>
          </div>
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Estimated cost saved (per year)</p>
            <p className="mt-2 text-3xl font-bold text-ink-900">{formatCurrency(annualCostSaved)}</p>
            <p className="mt-1 text-xs text-ink-400">Estimate, based on your team size — actual savings vary</p>
          </div>
        </div>
      )}

      {/* Connected tools — quick-glance strip, not a substitute for the
          Integrations marketplace. */}
      {connected.length > 0 && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Connected tools</p>
            <Link to="/tenant/integrations" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              Manage →
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {connected.map((integration) => (
              <Link
                key={integration.provider}
                to={`/tenant/integrations/${integration.provider}`}
                className="flex items-center gap-2 rounded-full border border-ink-100 py-1.5 pl-1.5 pr-3 hover:bg-ink-50"
              >
                <BrandIcon name={integration.name} slug={integration.iconSlug} size="sm" />
                <span className="text-xs font-medium text-ink-700">{integration.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Marketing performance — week-over-week trend per connected
          integration, derived from the same mock data used elsewhere
          (clearly labelled as sample data). */}
      {showMarketingSummary && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <div>
              <p className="text-sm font-semibold text-ink-900">Marketing performance</p>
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

      {/* Recent activity — last 5 entries, full history on the Activity
          Logs page. */}
      {recentActivity.length > 0 && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Recent activity</p>
            <Link to="/tenant/activity-logs" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-ink-100">
            {recentActivity.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-4 px-6 py-3">
                <p className="text-sm text-ink-700">{prettifyAction(entry.action)}</p>
                <p className="text-xs text-ink-400">{formatRelativeTime(entry.createdAt)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Toolkit — one section per connected category, only once it has at
          least one connected integration (and isn't hidden by the viewer's
          own customization), so nobody sees empty sections. Heading links
          to that category's combined toolkit page. */}
      {connectedByCategory.length > 0 && (
        <div className="mt-8 flex flex-col gap-8">
          {connectedByCategory.map(([category, items]) => (
            <div key={category}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">{category}</h2>
                <Link to={`/tenant/toolkit/${categorySlug(category)}`} className="text-xs font-medium text-brand-600 hover:text-brand-700">
                  Open toolkit →
                </Link>
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((integration) => {
                  const { stats: cardStats, isLive } = getDisplayStats(integration);
                  return (
                    <Link
                      key={integration.provider}
                      to={`/tenant/integrations/${integration.provider}`}
                      className="block rounded-2xl border border-ink-100 bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
                    >
                      <div className="flex items-center gap-3">
                        <BrandIcon name={integration.name} slug={integration.iconSlug} />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-ink-900">{integration.name}</p>
                          {integration.accountLabel && <p className="text-xs text-ink-400">{integration.accountLabel}</p>}
                        </div>
                        {isLive && <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Live</span>}
                      </div>
                      {cardStats.length > 0 && (
                        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ink-100 pt-4">
                          {cardStats.map((stat) => (
                            <div key={stat.label}>
                              <p className="text-sm font-bold text-ink-900">{stat.value}</p>
                              <p className="text-[10px] text-ink-500">{stat.label}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      <p className="mt-3 text-xs font-medium text-brand-600">View details →</p>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-dashed border-ink-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-ink-700">
          {connected.length > 0 ? 'More tools are on the way' : 'Connect your first tool to build your toolkit'}
        </p>
        <p className="mt-1 text-sm text-ink-400">
          {connected.length > 0
            ? 'More integrations, modules, and reporting tools will appear here as they become available.'
            : 'Once you connect an integration, its category unlocks right here on Overview.'}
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
