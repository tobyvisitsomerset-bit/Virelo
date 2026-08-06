import { useEffect, useState, type FormEvent } from 'react';
import { api, type Tenant } from '../../lib/api.ts';
import { Button } from '../../components/Button.tsx';

export default function BusinessSettings() {
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', industry: '', website: '', employeeCount: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.tenantSettings().then((result) => {
      setTenant(result.tenant);
      setForm({
        name: result.tenant.name,
        industry: result.tenant.industry || '',
        website: result.tenant.website || '',
        employeeCount: result.tenant.employeeCount || '',
      });
      setLoading(false);
    });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      const result = await api.updateTenantSettings(form);
      setTenant(result.tenant);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-8 text-ink-400">Loading…</div>;
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Business settings</h1>
      <p className="mt-1 text-sm text-ink-500">
        Slug: <span className="font-mono text-ink-700">{tenant?.slug}</span>
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex max-w-lg flex-col gap-4 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
        <div>
          <label className="block text-sm font-medium text-ink-700">Business name</label>
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink-700">Industry</label>
          <input
            value={form.industry}
            onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink-700">Website</label>
          <input
            value={form.website}
            onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink-700">Number of employees</label>
          <input
            value={form.employeeCount}
            onChange={(e) => setForm((f) => ({ ...f, employeeCount: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
        </div>

        {error && <p className="text-sm text-brand-600">{error}</p>}
        {saved && <p className="text-sm text-emerald-600">Saved.</p>}

        <Button type="submit" size="md" disabled={saving} className="w-fit">
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </form>
    </div>
  );
}
