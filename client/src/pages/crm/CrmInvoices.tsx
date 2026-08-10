import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type CrmContact, type CrmInvoice } from '../../lib/api.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

const STATUS_OPTIONS = ['draft', 'sent', 'paid', 'overdue', 'cancelled'] as const;

export default function CrmInvoices() {
  const [invoices, setInvoices] = useState<CrmInvoice[]>([]);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [invoicesResult, contactsResult] = await Promise.all([api.crmInvoices({ status: statusFilter || undefined }), api.crmContacts()]);
    setInvoices(invoicesResult.invoices);
    setContacts(contactsResult.contacts);
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const contactName = (id: string) => contacts.find((c) => c.id === id)?.businessName ?? '—';

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Invoices</h1>
          <p className="mt-1 text-sm text-ink-500">{invoices.length} invoice{invoices.length === 1 ? '' : 's'}</p>
        </div>
        <Button size="md" to="/tenant/crm/invoices/new">
          + New invoice
        </Button>
      </div>

      <div className="mt-6">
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
      ) : invoices.length === 0 ? (
        <p className="mt-6 text-sm text-ink-400">No invoices yet.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-ink-500">
                <th className="px-6 py-3 font-medium">Invoice</th>
                <th className="px-6 py-3 font-medium">Contact</th>
                <th className="px-6 py-3 font-medium">Date</th>
                <th className="px-6 py-3 font-medium">Due</th>
                <th className="px-6 py-3 font-medium">Total</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-ink-50">
                  <td className="px-6 py-3">
                    <Link to={`/tenant/crm/invoices/${inv.id}`} className="font-medium text-ink-900 hover:text-brand-600">
                      {inv.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-6 py-3 text-ink-500">{contactName(inv.contactId)}</td>
                  <td className="px-6 py-3 text-ink-500">{formatDate(inv.invoiceDate)}</td>
                  <td className="px-6 py-3 text-ink-500">{formatDate(inv.dueDate)}</td>
                  <td className="px-6 py-3 font-semibold text-ink-900">{formatMoney(inv.totalCents)}</td>
                  <td className="px-6 py-3">
                    <StatusBadge status={inv.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
