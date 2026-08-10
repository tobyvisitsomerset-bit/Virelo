import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, type IntegrationStatus } from '../../lib/api.ts';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';
import { getDisplayDetail, getDisplayStats, MOCK_TREND_DATA } from '../../content/mockIntegrationData.ts';

export default function IntegrationDetail() {
  const { provider } = useParams<{ provider: string }>();
  const navigate = useNavigate();
  const [integration, setIntegration] = useState<IntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.tenantIntegrations().then((result) => {
      const match = result.integrations.find((i) => i.provider === provider) ?? null;
      setIntegration(match);
      setLoading(false);
    });
  }, [provider]);

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  if (!integration || integration.status !== 'connected') {
    return (
      <div className="p-8">
        <p className="text-ink-500">This integration isn&rsquo;t connected.</p>
        <Link to="/tenant/integrations" className="mt-2 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
          Back to Integrations
        </Link>
      </div>
    );
  }

  const { stats, isLive } = getDisplayStats(integration);
  const trend = MOCK_TREND_DATA[integration.provider];
  const detail = getDisplayDetail(integration);

  async function handleDisconnect() {
    await api.disconnectIntegration(integration!.provider);
    navigate('/tenant/integrations', { replace: true });
  }

  return (
    <div className="p-8">
      <Link to="/tenant/integrations" className="text-xs font-medium text-ink-400 hover:text-ink-600">
        ← All integrations
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BrandIcon name={integration.name} slug={integration.iconSlug} />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">{integration.name}</h1>
            {integration.accountLabel && <p className="text-sm text-ink-500">{integration.accountLabel}</p>}
          </div>
          <StatusBadge status={integration.status} />
        </div>
        <Button size="md" variant="ghost" onClick={handleDisconnect}>
          Disconnect
        </Button>
      </div>

      {stats.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-ink-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-ink-700">No preview data available yet</p>
          <p className="mt-1 text-sm text-ink-400">A dedicated module for this integration hasn&rsquo;t been built yet.</p>
        </div>
      )}

      {stats.length > 0 && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-400">{stat.label}</p>
                  {isLive && <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Live</span>}
                </div>
                <p className="mt-2 text-3xl font-bold text-ink-900">{stat.value}</p>
              </div>
            ))}
          </div>

          {trend && (
            <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink-900">{trend.label}</p>
                <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-medium text-ink-500">Sample preview</span>
              </div>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend.points} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#E42313" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#E42313" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717A' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 11, fill: '#71717A' }} tickLine={false} axisLine={false} width={40} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5E5E7', fontSize: 12 }} />
                    <Area type="monotone" dataKey="value" stroke="#E42313" strokeWidth={2} fill="url(#trendFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {detail && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
              <div className="flex items-center gap-2 border-b border-ink-100 px-6 py-4">
                <p className="text-sm font-semibold text-ink-900">{detail.title}</p>
                {detail.isLive ? (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Live</span>
                ) : (
                  <span className="rounded-full bg-ink-50 px-2 py-0.5 text-[10px] font-medium text-ink-400">Sample preview — not live data</span>
                )}
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 text-ink-500">
                    {detail.columns.map((col) => (
                      <th key={col} className="px-6 py-3 font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {detail.rows.map((row, i) => (
                    <tr key={i}>
                      <td className="px-6 py-3 text-ink-900">{row.primary}</td>
                      <td className="px-6 py-3 text-ink-500">{row.secondary}</td>
                      <td className="px-6 py-3 font-semibold text-ink-900">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
