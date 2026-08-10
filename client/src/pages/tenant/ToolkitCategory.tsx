import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, type IntegrationStatus } from '../../lib/api.ts';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { categoryFromSlug } from '../../lib/integrationCategories.ts';
import {
  getDisplayDetail,
  getDisplayStats,
  getWeeklyTrend,
  MOCK_INTEGRATION_DATA,
  MOCK_TREND_DATA,
  RECOMMENDED_ACTION_COPY,
} from '../../content/mockIntegrationData.ts';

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

const LINE_COLORS = ['#E42313', '#0EA5E9', '#22C55E', '#F59E0B', '#8B5CF6', '#EC4899'];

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

  // One line per connected integration, sharing the same 14-day x-axis —
  // absolute values, not summed (a "followers" count and a "clicks" count
  // aren't the same unit, so stacking them would misrepresent the data).
  const trendSeries = items
    .map((integration) => ({ integration, trend: MOCK_TREND_DATA[integration.provider] }))
    .filter((s): s is { integration: IntegrationStatus; trend: NonNullable<(typeof MOCK_TREND_DATA)[string]> } => Boolean(s.trend));
  const mergedTrendData = trendSeries.length
    ? trendSeries[0].trend.points.map((point, i) => {
        const row: Record<string, string | number> = { date: point.date };
        trendSeries.forEach((s) => {
          row[s.integration.provider] = s.trend.points[i].value;
        });
        return row;
      })
    : [];

  return (
    <div className="p-8">
      <Link to="/tenant" className="text-xs font-medium text-ink-400 hover:text-ink-600">
        ← Overview
      </Link>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900">{category}</h1>
      <p className="mt-1 text-sm text-ink-500">
        Everything connected in {category}, combined in one place. Connect more {category} tools from Integrations to add them here.
      </p>

      {mergedTrendData.length > 0 && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink-900">Combined trend</p>
            <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-medium text-ink-500">Sample data</span>
          </div>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mergedTrendData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717A' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 11, fill: '#71717A' }} tickLine={false} axisLine={false} width={40} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5E5E7', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {trendSeries.map((s, i) => (
                  <Line
                    key={s.integration.provider}
                    type="monotone"
                    dataKey={s.integration.provider}
                    name={s.integration.name}
                    stroke={LINE_COLORS[i % LINE_COLORS.length]}
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {summaryRows.length > 0 && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">This week vs. last week</p>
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

      {/* Full section per connected app — stats + its own detail table,
          inline rather than just a link out, so the category page has real
          depth rather than being a thin summary layer. */}
      <div className="mt-8 flex flex-col gap-6">
        {items.map((integration) => {
          const { stats, isLive } = getDisplayStats(integration);
          const detail = getDisplayDetail(integration);
          return (
            <div key={integration.provider} className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-6 py-4">
                <div className="flex items-center gap-3">
                  <BrandIcon name={integration.name} slug={integration.iconSlug} />
                  <div>
                    <p className="text-sm font-semibold text-ink-900">{integration.name}</p>
                    {integration.accountLabel && <p className="text-xs text-ink-400">{integration.accountLabel}</p>}
                  </div>
                  {isLive && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Live</span>}
                </div>
                <Link to={`/tenant/integrations/${integration.provider}`} className="text-xs font-medium text-brand-600 hover:text-brand-700">
                  Full detail & chart →
                </Link>
              </div>

              {stats.length > 0 && (
                <div className="grid grid-cols-3 gap-4 px-6 py-5">
                  {stats.map((stat) => (
                    <div key={stat.label}>
                      <p className="text-lg font-bold text-ink-900">{stat.value}</p>
                      <p className="text-[11px] text-ink-500">{stat.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {detail && (
                <>
                  <div className="flex items-center gap-2 border-t border-ink-100 px-6 pt-4">
                    <p className="text-xs font-semibold text-ink-700">{detail.title}</p>
                    {detail.isLive && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Live</span>
                    )}
                  </div>
                  {isLive && !detail.isLive && (
                    <p className="bg-ink-50 px-6 py-2 text-[11px] font-medium text-ink-400">
                      Table below is still sample data — only the stats above are live
                    </p>
                  )}
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-ink-100 text-ink-500">
                        {detail.columns.map((col) => (
                          <th key={col} className="px-6 py-2.5 font-medium">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink-100">
                      {detail.rows.map((row, i) => (
                        <tr key={i}>
                          <td className="px-6 py-2.5 text-ink-900">{row.primary}</td>
                          <td className="px-6 py-2.5 text-ink-500">{row.secondary}</td>
                          <td className="px-6 py-2.5 font-semibold text-ink-900">{row.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
