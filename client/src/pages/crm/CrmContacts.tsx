import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type CrmContact, type CrmTier } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

const STATUS_OPTIONS = ['active', 'pending', 'expired', 'cancelled'] as const;

export default function CrmContacts() {
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [tiers, setTiers] = useState<CrmTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({ businessName: '', contactName: '', email: '', phone: '', tierId: '' });

  const load = useCallback(async () => {
    const [contactsResult, tiersResult] = await Promise.all([
      api.crmContacts({ search: search || undefined, membershipStatus: statusFilter || undefined }),
      api.crmTiers(),
    ]);
    setContacts(contactsResult.contacts);
    setTiers(tiersResult.tiers);
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => {
    const timeout = setTimeout(load, 200); // debounce search
    return () => clearTimeout(timeout);
  }, [load]);

  const tierName = (tierId: string | null) => tiers.find((t) => t.id === tierId)?.name ?? '—';

  async function handleCreate() {
    if (!form.businessName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.createCrmContact({ ...form, tierId: form.tierId || null });
      setForm({ businessName: '', contactName: '', email: '', phone: '', tierId: '' });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create contact');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Contacts</h1>
          <p className="mt-1 text-sm text-ink-500">{contacts.length} contact{contacts.length === 1 ? '' : 's'}</p>
        </div>
        <Button size="md" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : '+ Add contact'}
        </Button>
      </div>

      {showForm && (
        <div className="mt-4 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              placeholder="Business name *"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Contact name"
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
            />
            <select value={form.tierId} onChange={(e) => setForm({ ...form, tierId: e.target.value })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm">
              <option value="">No tier</option>
              {tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
          <Button size="md" className="mt-3" disabled={saving} onClick={handleCreate}>
            {saving ? 'Creating…' : 'Create contact'}
          </Button>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <input
          placeholder="Search contacts…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64 rounded-lg border border-ink-200 px-3 py-2 text-sm"
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-ink-200 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-ink-400">Loading…</p>
      ) : contacts.length === 0 ? (
        <p className="mt-6 text-sm text-ink-400">No contacts yet.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-ink-500">
                <th className="px-6 py-3 font-medium">Business</th>
                <th className="px-6 py-3 font-medium">Tier</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Renewal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {contacts.map((contact) => (
                <tr key={contact.id} className="hover:bg-ink-50">
                  <td className="px-6 py-3">
                    <Link to={`/tenant/crm/contacts/${contact.id}`} className="font-medium text-ink-900 hover:text-brand-600">
                      {contact.businessName}
                    </Link>
                    {contact.contactName && <p className="text-xs text-ink-400">{contact.contactName}</p>}
                  </td>
                  <td className="px-6 py-3 text-ink-500">{tierName(contact.tierId)}</td>
                  <td className="px-6 py-3">
                    <StatusBadge status={contact.membershipStatus} />
                  </td>
                  <td className="px-6 py-3 text-ink-500">{formatDate(contact.renewalDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
