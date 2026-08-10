import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type CrmInvoiceDetail as CrmInvoiceDetailData, type CrmInvoiceStatus } from '../../lib/api.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

const STATUS_OPTIONS: CrmInvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];

export default function CrmInvoiceDetail() {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<CrmInvoiceDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ paymentDate: new Date().toISOString().slice(0, 10), amount: '', note: '' });

  const load = useCallback(async () => {
    if (!invoiceId) return;
    const { invoice: result } = await api.crmInvoice(invoiceId);
    setInvoice(result);
    setLoading(false);
  }, [invoiceId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleStatusChange(status: CrmInvoiceStatus) {
    if (!invoiceId) return;
    await api.updateCrmInvoice(invoiceId, { status });
    await load();
  }

  async function handleAddPayment() {
    if (!invoiceId || !paymentForm.amount) return;
    await api.addCrmPayment(invoiceId, { paymentDate: paymentForm.paymentDate, amountCents: Math.round(Number(paymentForm.amount) * 100), note: paymentForm.note || undefined });
    setPaymentForm({ paymentDate: new Date().toISOString().slice(0, 10), amount: '', note: '' });
    setShowPaymentForm(false);
    await load();
  }

  async function handleDelete() {
    if (!invoiceId) return;
    await api.deleteCrmInvoice(invoiceId);
    navigate('/tenant/crm/invoices');
  }

  if (loading || !invoice) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <Link to="/tenant/crm/invoices" className="text-xs font-medium text-brand-600 hover:text-brand-700">
        ← All invoices
      </Link>

      <div className="mt-2 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">{invoice.invoiceNumber}</h1>
            <StatusBadge status={invoice.status} />
          </div>
          <Link to={`/tenant/crm/contacts/${invoice.contactId}`} className="text-sm text-ink-500 hover:text-brand-600">
            {invoice.contact.businessName}
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <select value={invoice.status} onChange={(e) => handleStatusChange(e.target.value as CrmInvoiceStatus)} className="rounded-lg border border-ink-200 px-3 py-2 text-sm">
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Button size="md" variant="ghost" to={`/tenant/crm/invoices/${invoice.id}/edit`}>
            Edit
          </Button>
          <a href={api.crmInvoicePdfUrl(invoice.id)} target="_blank" rel="noreferrer" className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
            Preview PDF
          </a>
          <a href={api.crmInvoicePdfUrl(invoice.id, 'download')} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">
            Download PDF
          </a>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-ink-100 bg-white shadow-card lg:col-span-2">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-ink-500">
                <th className="px-6 py-3 font-medium">Description</th>
                <th className="px-6 py-3 font-medium">Qty</th>
                <th className="px-6 py-3 font-medium">Unit price</th>
                <th className="px-6 py-3 font-medium">VAT</th>
                <th className="px-6 py-3 font-medium">Line total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {invoice.items.map((item) => {
                const lineTotal = Math.round(Number(item.quantity) * item.unitPriceCents * (1 + Number(item.vatRate) / 100));
                return (
                  <tr key={item.id}>
                    <td className="px-6 py-3 text-ink-900">{item.description}</td>
                    <td className="px-6 py-3 text-ink-500">{item.quantity}</td>
                    <td className="px-6 py-3 text-ink-500">{formatMoney(item.unitPriceCents)}</td>
                    <td className="px-6 py-3 text-ink-500">{item.vatRate}%</td>
                    <td className="px-6 py-3 font-semibold text-ink-900">{formatMoney(lineTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex justify-end border-t border-ink-100 px-6 py-4">
            <div className="w-64 space-y-1 text-sm">
              <div className="flex justify-between text-ink-500">
                <span>Subtotal</span>
                <span>{formatMoney(invoice.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-ink-500">
                <span>VAT</span>
                <span>{formatMoney(invoice.vatCents)}</span>
              </div>
              <div className="flex justify-between font-semibold text-ink-900">
                <span>Total</span>
                <span>{formatMoney(invoice.totalCents)}</span>
              </div>
              {invoice.amountPaidCents > 0 && (
                <>
                  <div className="flex justify-between text-ink-500">
                    <span>Paid</span>
                    <span>-{formatMoney(invoice.amountPaidCents)}</span>
                  </div>
                  <div className="flex justify-between border-t border-ink-100 pt-1 font-semibold text-ink-900">
                    <span>Amount due</span>
                    <span>{formatMoney(invoice.amountDueCents)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
          {invoice.notes && (
            <div className="border-t border-ink-100 px-6 py-4">
              <p className="text-xs font-medium text-ink-500">Notes</p>
              <p className="mt-1 text-sm text-ink-700">{invoice.notes}</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Payments</p>
            <button type="button" onClick={() => setShowPaymentForm((s) => !s)} className="text-xs font-medium text-brand-600 hover:text-brand-700">
              {showPaymentForm ? 'Cancel' : '+ Record payment'}
            </button>
          </div>
          {showPaymentForm && (
            <div className="space-y-2 border-b border-ink-100 px-6 py-3">
              <input type="date" value={paymentForm.paymentDate} onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
              <input
                type="number"
                step="0.01"
                placeholder="Amount £"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm"
              />
              <input placeholder="Note" value={paymentForm.note} onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
              <Button size="md" onClick={handleAddPayment}>
                Record payment
              </Button>
            </div>
          )}
          {invoice.payments.length === 0 ? (
            <p className="px-6 py-4 text-sm text-ink-400">No payments recorded.</p>
          ) : (
            <div className="divide-y divide-ink-100">
              {invoice.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm text-ink-900">{formatMoney(p.amountCents)}</p>
                    {p.note && <p className="text-xs text-ink-400">{p.note}</p>}
                  </div>
                  <span className="text-xs text-ink-500">{formatDate(p.paymentDate)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-ink-100 px-6 py-4">
            <button type="button" onClick={handleDelete} className="text-xs font-medium text-red-600 hover:text-red-700">
              Delete invoice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
