import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type CrmContact } from '../../lib/api.ts';
import { useModuleEnabled } from '../../lib/modules.tsx';
import { Button } from '../../components/Button.tsx';

export default function AuditRun() {
  const navigate = useNavigate();
  const crmEnabled = useModuleEnabled('crm');
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [label, setLabel] = useState('');
  const [contactId, setContactId] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (crmEnabled) api.crmContacts().then((r) => setContacts(r.contacts));
  }, [crmEnabled]);

  async function handleSubmit() {
    if (!websiteUrl.trim()) {
      setError('Enter a website URL');
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const { audit } = await api.runAudit({ websiteUrl: websiteUrl.trim(), label: label.trim() || undefined, contactId: contactId || undefined });
      navigate(`/tenant/audits/${audit.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run audit');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Run a website audit</h1>
      <p className="mt-1 text-sm text-ink-500">
        Crawls up to 15 pages of the site (capped to keep this quick) and checks SEO, metadata, content, accessibility and link
        health.
      </p>

      <div className="mt-6 max-w-xl rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-ink-500">Website URL *</label>
            <input
              placeholder="https://example.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-ink-500">Label (optional)</label>
            <input placeholder="e.g. Main site" value={label} onChange={(e) => setLabel(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          </div>
          {crmEnabled && contacts.length > 0 && (
            <div>
              <label className="text-xs font-medium text-ink-500">Link to a CRM contact (optional)</label>
              <select value={contactId} onChange={(e) => setContactId(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
                <option value="">No contact</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.businessName}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-ink-400">Ties this audit to a client, so it shows up on their contact profile.</p>
            </div>
          )}
        </div>

        {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

        <Button size="md" className="mt-5 w-full justify-center" disabled={running} onClick={handleSubmit}>
          {running ? 'Running audit…' : 'Run audit'}
        </Button>
        {running && <p className="mt-2 text-center text-xs text-ink-400">This can take up to a minute for larger sites — hang tight.</p>}
      </div>
    </div>
  );
}
