import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type Audit } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

function scoreTone(score: number | null): string {
  if (score === null) return 'text-ink-400';
  if (score >= 70) return 'text-emerald-600';
  if (score >= 50) return 'text-amber-600';
  return 'text-red-600';
}

export default function AuditsDashboard() {
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const result = await api.audits();
    setAudits(result.audits);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Website Audits</h1>
          <p className="mt-1 text-sm text-ink-500">Structured SEO, accessibility, and link-health audits for any site you manage.</p>
        </div>
        <Button size="md" to="/tenant/audits/new">
          Run new audit
        </Button>
      </div>

      {audits.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-8 text-center shadow-card">
          <p className="text-sm text-ink-500">No audits yet.</p>
          <Link to="/tenant/audits/new" className="mt-2 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
            Run your first audit →
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-ink-500">
                <th className="px-6 py-3 font-medium">Site</th>
                <th className="px-6 py-3 font-medium">Score</th>
                <th className="px-6 py-3 font-medium">Issues</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Run</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {audits.map((audit) => (
                <tr key={audit.id} className="hover:bg-ink-50">
                  <td className="px-6 py-3">
                    <Link to={`/tenant/audits/${audit.id}`} className="font-medium text-ink-900 hover:text-brand-600">
                      {audit.label || audit.websiteUrl}
                    </Link>
                    {audit.label && <p className="text-xs text-ink-400">{audit.websiteUrl}</p>}
                  </td>
                  <td className={`px-6 py-3 font-semibold ${scoreTone(audit.overallScore)}`}>{audit.overallScore ?? '—'}</td>
                  <td className="px-6 py-3 text-ink-500">
                    {audit.criticalIssueCount} critical · {audit.warningIssueCount} warning
                  </td>
                  <td className="px-6 py-3">
                    <StatusBadge status={audit.status} />
                  </td>
                  <td className="px-6 py-3 text-ink-500">{formatDate(audit.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
