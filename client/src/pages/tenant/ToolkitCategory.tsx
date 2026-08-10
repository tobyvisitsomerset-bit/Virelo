import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type IntegrationStatus } from '../../lib/api.ts';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { categoryFromSlug } from '../../lib/integrationCategories.ts';
import { getWeeklyTrend, MOCK_INTEGRATION_DATA, RECOMMENDED_ACTION_COPY } from '../../content/mockIntegrationData.ts';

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

export default function ToolkitCategory() {
  const { category: categorySlug } = useParams<{ category: string }>();
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.tenantIntegrations().then((result) => {
      setIntegrations(result.integrations);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  const category = categoryFromSlug(categorySlug ?? '');
  const items = category ? integrations.filter((i) => i.category === category && i.status === 'connected') : [];

  if (!category || items.length === 0) {
    return (
      <div className="p-8">
        <Link to="/tenant" className="text-xs font-medium text-ink-400 hover:text-ink-600">
          ← Overview
        </Link>
        <div className="mt-6 rounded-2xl border border-dashed border-ink-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-ink-700">Nothing connected here yet</p>
          <p className="mt-1 text-sm text-ink-400">
            Connect a {category ?? 'matching'} integration to unlock this part of your toolkit.
          </p>
          <Link to="/tenant/integrations" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
            Go to Integrations →
          </Link>
        </div>
      </div>
    );
  }

  const summaryRows = items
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

  return (
    <div className="p-8">
      <Link to="/tenant" className="text-xs font-medium text-ink-400 hover:text-ink-600">
        ← Overview
      </Link>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900">{category}</h1>
      <p className="mt-1 text-sm text-ink-500">
        Everything connected in {category}, combined in one place. Connect more {category} tools from Integrations to add them here.
      </p>

      {summaryRows.length > 0 && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Combined performance</p>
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
        </div>
      )}

      {summaryRows.length > 0 && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Recommended actions</p>
          {recommendedActions.length === 0 && (
            <p className="mt-2 text-sm text-ink-500">Everything's trending well this week — nothing needs your attention.</p>
          )}
          <ul className="mt-2 flex flex-col gap-1.5">
            {recommendedActions.map((action) => (
              <li key={action} className="flex items-start gap-2 text-sm text-ink-700">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                {action}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            <p className="mt-3 text-xs font-medium text-brand-600">Full detail & chart →</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
