import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, type ReportingSummary } from '../../lib/api.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { useModuleEnabled } from '../../lib/modules.tsx';

function scoreTone(score: number | null): string {
  if (score === null) return 'text-ink-400';
  if (score >= 70) return 'text-emerald-600';
  if (score >= 50) return 'text-amber-600';
  return 'text-red-600';
}

export default function ReportingDashboard() {
  const crmEnabled = useModuleEnabled('crm');
  const auditsEnabled = useModuleEnabled('website_audits');
  const [summary, setSummary] = useState<ReportingSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.reportingSummary().then((result) => {
      setSummary(result);
      setLoading(false);
    });
  }, []);

  if (loading || !summary) return <div className="p-8 text-ink-400">Loading…</div>;

  const chartData = summary.audits.scoreHistory.map((point) => ({
    date: formatDate(point.createdAt),
    score: point.overallScore ?? 0,
  }));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Reporting</h1>
      <p className="mt-1 text-sm text-ink-500">A cross-module view of what's happening across your business — head to each module for full detail.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {crmEnabled && (
          <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <p className="text-2xl font-bold text-ink-900">{formatMoney(summary.crm.totalOutstandingCents)}</p>
            <p className="mt-1 text-xs text-ink-500">Outstanding invoices ({summary.crm.outstandingInvoiceCount})</p>
          </div>
        )}
        {auditsEnabled && (
          <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <p className={`text-2xl font-bold ${scoreTone(summary.audits.averageScore)}`}>{summary.audits.averageScore ?? '—'}</p>
            <p className="mt-1 text-xs text-ink-500">Average audit score ({summary.audits.siteCount} sites)</p>
          </div>
        )}
        <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
          <p className="text-2xl font-bold text-ink-900">
            {summary.integrations.connectedCount} <span className="text-base font-normal text-ink-400">/ {summary.integrations.catalogCount}</span>
          </p>
          <p className="mt-1 text-xs text-ink-500">Connected integrations</p>
        </div>
      </div>

      {crmEnabled && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink-900">CRM</p>
            <Link to="/tenant/crm" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              Full CRM dashboard →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-lg font-bold text-ink-900">{summary.crm.activeContacts}</p>
              <p className="text-[11px] text-ink-500">Active contacts</p>
            </div>
            <div>
              <p className="text-lg font-bold text-ink-900">{summary.crm.renewalsDueCount}</p>
              <p className="text-[11px] text-ink-500">Renewals due (30 days)</p>
            </div>
            <div>
              <p className={`text-lg font-bold ${summary.crm.overdueInvoiceCount > 0 ? 'text-red-600' : 'text-ink-900'}`}>{summary.crm.overdueInvoiceCount}</p>
              <p className="text-[11px] text-ink-500">Overdue invoices</p>
            </div>
            <div>
              <p className="text-lg font-bold text-ink-900">{formatMoney(summary.crm.totalOutstandingCents)}</p>
              <p className="text-[11px] text-ink-500">Total outstanding</p>
            </div>
          </div>
        </div>
      )}

      {auditsEnabled && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink-900">Website Audits</p>
            <Link to="/tenant/audits" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              Full audits dashboard →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-lg font-bold text-ink-900">{summary.audits.siteCount}</p>
              <p className="text-[11px] text-ink-500">Sites audited</p>
            </div>
            <div>
              <p className={`text-lg font-bold ${summary.audits.sitesWithCriticalIssues > 0 ? 'text-red-600' : 'text-ink-900'}`}>{summary.audits.sitesWithCriticalIssues}</p>
              <p className="text-[11px] text-ink-500">With critical issues</p>
            </div>
            <div>
              <p className="text-lg font-bold text-ink-900">{summary.audits.auditsLast30Days}</p>
              <p className="text-[11px] text-ink-500">Audits run (30 days)</p>
            </div>
            <div>
              <p className={`text-lg font-bold ${scoreTone(summary.audits.averageScore)}`}>{summary.audits.averageScore ?? '—'}</p>
              <p className="text-[11px] text-ink-500">Average score</p>
            </div>
          </div>

          {summary.audits.scoreHistoryUrl && chartData.length > 1 && (
            <div className="mt-6">
              <p className="text-xs font-medium text-ink-500">Score history — {summary.audits.scoreHistoryUrl}</p>
              <div className="mt-2 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#E42313" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#E42313" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717A' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#71717A' }} tickLine={false} axisLine={false} width={30} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E5E5E7', fontSize: 12 }} />
                    <Area type="monotone" dataKey="score" stroke="#E42313" strokeWidth={2} fill="url(#scoreFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-ink-900">Integrations</p>
          <Link to="/tenant/integrations" className="text-xs font-medium text-brand-600 hover:text-brand-700">
            Manage integrations →
          </Link>
        </div>
        {summary.integrations.connected.length === 0 ? (
          <p className="mt-4 text-sm text-ink-400">No integrations connected yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-ink-100">
            {summary.integrations.connected.map((integration) => (
              <div key={integration.provider} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <BrandIcon name={integration.name} slug={integration.iconSlug} size="sm" />
                  <span className="text-sm text-ink-900">{integration.name}</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-ink-500">
                  {integration.lastMetrics && integration.lastMetrics.length > 0 && (
                    <span>
                      {integration.lastMetrics[0].sourceLabel}: <span className="font-medium text-ink-700">{integration.lastMetrics[0].value.toLocaleString('en-GB')}</span>
                    </span>
                  )}
                  <span>{integration.lastSyncedAt ? `Synced ${formatDate(integration.lastSyncedAt)}` : 'Never synced'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
