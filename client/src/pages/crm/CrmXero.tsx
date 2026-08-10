import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type CrmXeroResult } from '../../lib/api.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';

export default function CrmXero() {
  const [result, setResult] = useState<CrmXeroResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.crmXero().then((r) => {
      setResult(r);
      setLoading(false);
    });
  }, []);

  if (loading || !result) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Xero</h1>
      <p className="mt-1 text-sm text-ink-500">Read-only view of outstanding sales invoices from your connected Xero account.</p>

      {!result.connected ? (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-8 text-center shadow-card">
          <p className="text-sm text-ink-500">Xero isn't connected yet.</p>
          <Link to="/tenant/integrations" className="mt-2 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
            Connect Xero →
          </Link>
        </div>
      ) : 'error' in result ? (
        <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">{result.error}</div>
      ) : (
        <>
          {result.tenantName && <p className="mt-4 text-xs text-ink-400">Connected to {result.tenantName}</p>}
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <p className="text-2xl font-bold text-ink-900">{result.count}</p>
              <p className="mt-1 text-xs text-ink-500">Outstanding invoices</p>
            </div>
            <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <p className="text-2xl font-bold text-ink-900">{formatMoney(result.totalOutstandingCents)}</p>
              <p className="mt-1 text-xs text-ink-500">Total outstanding</p>
            </div>
            <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <p className={`text-2xl font-bold ${result.overdueCount > 0 ? 'text-red-600' : 'text-ink-900'}`}>{result.overdueCount}</p>
              <p className="mt-1 text-xs text-ink-500">Overdue</p>
            </div>
          </div>

          {result.invoices.length === 0 ? (
            <p className="mt-6 text-sm text-ink-400">No outstanding invoices.</p>
          ) : (
            <div className="mt-6 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-ink-100 text-ink-500">
                    <th className="px-6 py-3 font-medium">Contact</th>
                    <th className="px-6 py-3 font-medium">Invoice</th>
                    <th className="px-6 py-3 font-medium">Due date</th>
                    <th className="px-6 py-3 font-medium">Amount due</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {result.invoices.map((inv) => (
                    <tr key={inv.id} className={inv.overdue ? 'bg-red-50/40' : undefined}>
                      <td className="px-6 py-3 text-ink-900">{inv.contact}</td>
                      <td className="px-6 py-3 text-ink-500">{inv.number}</td>
                      <td className={`px-6 py-3 ${inv.overdue ? 'font-medium text-red-600' : 'text-ink-500'}`}>{formatDate(inv.dueDate)}</td>
                      <td className="px-6 py-3 font-semibold text-ink-900">{formatMoney(inv.amountDueCents)}</td>
                      <td className="px-6 py-3 text-ink-500">{inv.status}</td>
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
