import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type AuditDetail as AuditDetailData, type AuditIssue } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

const CATEGORIES: { key: keyof AuditDetailData; label: string }[] = [
  { key: 'technicalScore', label: 'Technical' },
  { key: 'metadataScore', label: 'Metadata' },
  { key: 'contentScore', label: 'Content' },
  { key: 'accessibilityScore', label: 'Accessibility' },
  { key: 'linkHealthScore', label: 'Link health' },
];

const SEVERITY_ORDER: AuditIssue['severity'][] = ['critical', 'warning', 'minor'];

function scoreTone(score: number | null): string {
  if (score === null) return 'text-ink-400';
  if (score >= 70) return 'text-emerald-600';
  if (score >= 50) return 'text-amber-600';
  return 'text-red-600';
}

export default function AuditDetail() {
  const { auditId } = useParams<{ auditId: string }>();
  const navigate = useNavigate();
  const [audit, setAudit] = useState<AuditDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [rerunning, setRerunning] = useState(false);

  const load = useCallback(async () => {
    if (!auditId) return;
    const { audit: result } = await api.audit(auditId);
    setAudit(result);
    setLoading(false);
  }, [auditId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleIssueStatus(issue: AuditIssue, status: AuditIssue['status']) {
    if (!auditId) return;
    await api.updateAuditIssueStatus(auditId, issue.id, status);
    await load();
  }

  async function handleRerun() {
    if (!audit) return;
    setRerunning(true);
    try {
      const { audit: newAudit } = await api.runAudit({ websiteUrl: audit.websiteUrl, label: audit.label ?? undefined, contactId: audit.contactId ?? undefined });
      navigate(`/tenant/audits/${newAudit.id}`);
    } finally {
      setRerunning(false);
    }
  }

  async function handleDelete() {
    if (!auditId) return;
    await api.deleteAudit(auditId);
    navigate('/tenant/audits');
  }

  if (loading || !audit) return <div className="p-8 text-ink-400">Loading…</div>;

  if (audit.status === 'running') {
    return (
      <div className="p-8">
        <p className="text-sm text-ink-400">This audit is still running — refresh in a moment.</p>
      </div>
    );
  }

  if (audit.status === 'failed') {
    return (
      <div className="p-8">
        <Link to="/tenant/audits" className="text-xs font-medium text-brand-600 hover:text-brand-700">
          ← All audits
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900">{audit.label || audit.websiteUrl}</h1>
        <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">
          Audit failed: {audit.errorMessage || 'Unknown error'}
        </div>
        <Button size="md" className="mt-4" disabled={rerunning} onClick={handleRerun}>
          {rerunning ? 'Retrying…' : 'Retry audit'}
        </Button>
      </div>
    );
  }

  const issuesBySeverity = SEVERITY_ORDER.map((severity) => ({ severity, issues: audit.issues.filter((i) => i.severity === severity) }));

  return (
    <div className="p-8">
      <Link to="/tenant/audits" className="text-xs font-medium text-brand-600 hover:text-brand-700">
        ← All audits
      </Link>

      <div className="mt-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">{audit.label || audit.websiteUrl}</h1>
          <p className="text-sm text-ink-500">{audit.websiteUrl}</p>
          <p className="mt-1 text-xs text-ink-400">
            Run {formatDate(audit.createdAt)}
            {audit.auditedByName && <> · Audited by {audit.auditedByName}</>}
            {audit.contact && (
              <>
                {' '}
                · Linked to{' '}
                <Link to={`/tenant/crm/contacts/${audit.contact.id}`} className="text-brand-600 hover:text-brand-700">
                  {audit.contact.businessName}
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="md" variant="ghost" disabled={rerunning} onClick={handleRerun}>
            {rerunning ? 'Running…' : 'Re-run audit'}
          </Button>
          <a href={api.auditPdfUrl(audit.id)} target="_blank" rel="noreferrer" className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
            Preview PDF
          </a>
          <a href={api.auditPdfUrl(audit.id, 'download')} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">
            Download PDF
          </a>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
        <div className="flex items-center gap-8">
          <div>
            <p className={`text-4xl font-bold ${scoreTone(audit.overallScore)}`}>{audit.overallScore ?? '—'}</p>
            <p className="mt-1 text-xs text-ink-500">Overall score</p>
          </div>
          <div className="grid flex-1 grid-cols-5 gap-4">
            {CATEGORIES.map(({ key, label }) => (
              <div key={key}>
                <p className={`text-xl font-bold ${scoreTone(audit[key] as number | null)}`}>{(audit[key] as number | null) ?? '—'}</p>
                <p className="mt-1 text-[11px] text-ink-500">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 text-xs text-ink-500">
          {audit.pagesCrawled} pages crawled · {audit.linksChecked} links checked · {audit.criticalIssueCount} critical ·{' '}
          {audit.warningIssueCount} warning · {audit.brokenLinkCount} broken links · {audit.passedCheckCount} checks passed
        </p>
      </div>

      {audit.previousAudits.length > 0 && (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
          <p className="mb-2 text-xs font-semibold text-ink-500">Previous audits of this URL</p>
          <div className="flex flex-wrap gap-2">
            {audit.previousAudits.map((prev) => (
              <Link key={prev.id} to={`/tenant/audits/${prev.id}`} className="flex items-center gap-2 rounded-full border border-ink-100 px-3 py-1.5 text-xs hover:bg-ink-50">
                <span className={`font-semibold ${scoreTone(prev.overallScore)}`}>{prev.overallScore ?? '—'}</span>
                <span className="text-ink-500">{formatDate(prev.createdAt)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 space-y-6">
        {issuesBySeverity.map(({ severity, issues }) =>
          issues.length === 0 ? null : (
            <div key={severity} className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
              <div className="border-b border-ink-100 px-6 py-4">
                <p className="text-sm font-semibold capitalize text-ink-900">
                  {severity} ({issues.length})
                </p>
              </div>
              <div className="divide-y divide-ink-100">
                {issues.map((issue) => (
                  <div key={issue.id} className="flex items-start justify-between gap-4 px-6 py-4">
                    <div>
                      <p className="text-sm text-ink-900">{issue.description}</p>
                      {issue.pageUrl && <p className="mt-1 text-xs text-ink-400">{issue.pageUrl}</p>}
                      {issue.recommendedFix && <p className="mt-1 text-xs text-ink-500">Fix: {issue.recommendedFix}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        value={issue.status}
                        onChange={(e) => handleIssueStatus(issue, e.target.value as AuditIssue['status'])}
                        className="rounded-lg border border-ink-200 px-2 py-1 text-xs"
                      >
                        <option value="open">Open</option>
                        <option value="fixed">Fixed</option>
                        <option value="ignored">Ignored</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        )}
      </div>

      {audit.brokenLinks.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Broken links ({audit.brokenLinks.length})</p>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-ink-500">
                <th className="px-6 py-2.5 font-medium">Link</th>
                <th className="px-6 py-2.5 font-medium">Status</th>
                <th className="px-6 py-2.5 font-medium">Type</th>
                <th className="px-6 py-2.5 font-medium">Found on</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {audit.brokenLinks.map((link) => (
                <tr key={link.id}>
                  <td className="px-6 py-2.5 text-ink-900">{link.brokenUrl}</td>
                  <td className="px-6 py-2.5 text-red-600">{link.statusCode ?? 'unreachable'}</td>
                  <td className="px-6 py-2.5 text-ink-500 capitalize">{link.linkType}</td>
                  <td className="px-6 py-2.5 text-ink-400">{link.sourcePageUrl}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {audit.pages.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Crawled pages ({audit.pages.length})</p>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-ink-500">
                <th className="px-6 py-2.5 font-medium">Page</th>
                <th className="px-6 py-2.5 font-medium">Status</th>
                <th className="px-6 py-2.5 font-medium">Title</th>
                <th className="px-6 py-2.5 font-medium">Words</th>
                <th className="px-6 py-2.5 font-medium">Images</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {audit.pages.map((page) => (
                <tr key={page.id}>
                  <td className="px-6 py-2.5 text-ink-900">{page.pageUrl}</td>
                  <td className={`px-6 py-2.5 ${page.statusCode && page.statusCode >= 400 ? 'text-red-600' : 'text-ink-500'}`}>{page.statusCode ?? '—'}</td>
                  <td className="px-6 py-2.5 text-ink-500">{page.title ?? '—'}</td>
                  <td className="px-6 py-2.5 text-ink-500">{page.wordCount}</td>
                  <td className="px-6 py-2.5 text-ink-500">
                    {page.imageCount}
                    {page.missingAltCount > 0 && <span className="text-amber-600"> ({page.missingAltCount} missing alt)</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6">
        <button type="button" onClick={handleDelete} className="text-xs font-medium text-red-600 hover:text-red-700">
          Delete audit
        </button>
      </div>
    </div>
  );
}
