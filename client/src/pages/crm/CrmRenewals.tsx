import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, type CrmContact, type CrmTier } from '../../lib/api.ts';
import { daysUntil, formatDate } from '../../lib/format.ts';
import { Button } from '../../components/Button.tsx';

type Tone = 'critical' | 'amber' | 'good';

function toneFor(days: number): Tone {
  if (days < 0) return 'critical';
  if (days <= 30) return 'amber';
  return 'good';
}

const TONE_CLASSES: Record<Tone, string> = {
  critical: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  good: 'bg-emerald-50 text-emerald-700',
};

export default function CrmRenewals() {
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [tiers, setTiers] = useState<CrmTier[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    const [contactsResult, tiersResult] = await Promise.all([api.crmContacts(), api.crmTiers()]);
    setContacts(contactsResult.contacts.filter((c) => c.renewalDate));
    setTiers(tiersResult.tiers);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleGenerateInvoice(contact: CrmContact) {
    if (!contact.tierId) {
      navigate(`/tenant/crm/invoices/new?contactId=${contact.id}`);
      return;
    }
    navigate(`/tenant/crm/invoices/new?contactId=${contact.id}&tierId=${contact.tierId}`);
  }

  const sorted = [...contacts].sort((a, b) => (a.renewalDate! < b.renewalDate! ? -1 : 1));

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Renewals</h1>
      <p className="mt-1 text-sm text-ink-500">{contacts.length} contact{contacts.length === 1 ? '' : 's'} with a renewal date set.</p>

      {sorted.length === 0 ? (
        <p className="mt-6 text-sm text-ink-400">No renewal dates set yet.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-ink-500">
                <th className="px-6 py-3 font-medium">Business</th>
                <th className="px-6 py-3 font-medium">Tier</th>
                <th className="px-6 py-3 font-medium">Renewal date</th>
                <th className="px-6 py-3 font-medium"></th>
                <th className="px-6 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {sorted.map((contact) => {
                const days = daysUntil(contact.renewalDate!);
                const tone = toneFor(days);
                const tierName = tiers.find((t) => t.id === contact.tierId)?.name ?? '—';
                return (
                  <tr key={contact.id}>
                    <td className="px-6 py-3">
                      <Link to={`/tenant/crm/contacts/${contact.id}`} className="font-medium text-ink-900 hover:text-brand-600">
                        {contact.businessName}
                      </Link>
                    </td>
                    <td className="px-6 py-3 text-ink-500">{tierName}</td>
                    <td className="px-6 py-3 text-ink-500">{formatDate(contact.renewalDate)}</td>
                    <td className="px-6 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${TONE_CLASSES[tone]}`}>
                        {days < 0 ? `${Math.abs(days)} days overdue` : days === 0 ? 'Due today' : `${days} days`}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Button size="md" variant="ghost" onClick={() => handleGenerateInvoice(contact)}>
                        Generate renewal invoice
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
