import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, type CrmContact, type CrmInvoiceItemInput } from '../../lib/api.ts';
import { formatMoney } from '../../lib/format.ts';
import { Button } from '../../components/Button.tsx';

type LineItem = CrmInvoiceItemInput & { key: number };

let keySeq = 0;
function blankLine(): LineItem {
  return { key: keySeq++, description: '', quantity: 1, unitPriceCents: 0, vatRate: 20 };
}

export default function CrmInvoiceForm() {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(invoiceId);

  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [contactId, setContactId] = useState(searchParams.get('contactId') ?? '');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [notes, setNotes] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [reference, setReference] = useState('');
  const [items, setItems] = useState<LineItem[]>([blankLine()]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const contactsResult = await api.crmContacts();
    setContacts(contactsResult.contacts);

    if (invoiceId) {
      const { invoice } = await api.crmInvoice(invoiceId);
      setContactId(invoice.contactId);
      setInvoiceDate(invoice.invoiceDate);
      setDueDate(invoice.dueDate ?? '');
      setPaymentTerms(invoice.paymentTerms ?? '');
      setNotes(invoice.notes ?? '');
      setPoNumber(invoice.poNumber ?? '');
      setReference(invoice.reference ?? '');
      setItems(
        invoice.items.length > 0
          ? invoice.items.map((it) => ({ key: keySeq++, description: it.description, quantity: Number(it.quantity), unitPriceCents: it.unitPriceCents, vatRate: Number(it.vatRate) }))
          : [blankLine()]
      );
    } else {
      const tierId = searchParams.get('tierId');
      if (tierId) {
        const preview = await api.membershipFeePreview(tierId);
        setItems([{ key: keySeq++, description: preview.description, quantity: 1, unitPriceCents: preview.unitPriceCents, vatRate: preview.vatRate }]);
      }
    }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  useEffect(() => {
    load();
  }, [load]);

  function updateItem(key: number, field: keyof CrmInvoiceItemInput, value: string | number) {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, [field]: value } : it)));
  }

  function addLine() {
    setItems((prev) => [...prev, blankLine()]);
  }

  function removeLine(key: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.key !== key) : prev));
  }

  const totals = items.reduce(
    (acc, it) => {
      const lineSubtotal = Math.round((it.quantity ?? 1) * it.unitPriceCents);
      const lineVat = Math.round(lineSubtotal * ((it.vatRate ?? 20) / 100));
      return { subtotal: acc.subtotal + lineSubtotal, vat: acc.vat + lineVat };
    },
    { subtotal: 0, vat: 0 }
  );

  async function handleSubmit() {
    if (!contactId) {
      setError('Choose a contact');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      contactId,
      invoiceDate,
      dueDate: dueDate || null,
      paymentTerms: paymentTerms || null,
      notes: notes || null,
      poNumber: poNumber || null,
      reference: reference || null,
      items: items.filter((it) => it.description.trim()).map(({ key: _key, ...rest }) => rest),
    };
    try {
      if (isEdit && invoiceId) {
        await api.updateCrmInvoice(invoiceId, payload);
        navigate(`/tenant/crm/invoices/${invoiceId}`);
      } else {
        const { invoice } = await api.createCrmInvoice(payload);
        navigate(`/tenant/crm/invoices/${invoice.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">{isEdit ? 'Edit invoice' : 'New invoice'}</h1>

      <div className="mt-6 grid gap-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-ink-500">Contact *</label>
            <select value={contactId} onChange={(e) => setContactId(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
              <option value="">Select a contact…</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName}
                </option>
              ))}
            </select>
          </div>
          <div />
          <div>
            <label className="text-xs font-medium text-ink-500">Invoice date</label>
            <input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-ink-500">Due date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-ink-500">PO number</label>
            <input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-ink-500">Reference</label>
            <input value={reference} onChange={(e) => setReference(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold text-ink-900">Line items</p>
          <div className="mt-2 space-y-2">
            {items.map((item) => (
              <div key={item.key} className="grid grid-cols-12 gap-2">
                <input
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => updateItem(item.key, 'description', e.target.value)}
                  className="col-span-5 rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => updateItem(item.key, 'quantity', Number(e.target.value))}
                  className="col-span-2 rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Unit price £"
                  value={item.unitPriceCents / 100}
                  onChange={(e) => updateItem(item.key, 'unitPriceCents', Math.round(Number(e.target.value) * 100))}
                  className="col-span-2 rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="VAT %"
                  value={item.vatRate}
                  onChange={(e) => updateItem(item.key, 'vatRate', Number(e.target.value))}
                  className="col-span-2 rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <button type="button" onClick={() => removeLine(item.key)} className="col-span-1 text-xs text-red-600 hover:text-red-700">
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addLine} className="mt-2 text-xs font-medium text-brand-600 hover:text-brand-700">
            + Add line
          </button>
        </div>

        <div className="flex justify-end">
          <div className="w-64 space-y-1 text-sm">
            <div className="flex justify-between text-ink-500">
              <span>Subtotal</span>
              <span>{formatMoney(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>VAT</span>
              <span>{formatMoney(totals.vat)}</span>
            </div>
            <div className="flex justify-between border-t border-ink-100 pt-1 font-semibold text-ink-900">
              <span>Total</span>
              <span>{formatMoney(totals.subtotal + totals.vat)}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-ink-500">Payment terms</label>
            <input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-ink-500">Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          </div>
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <div className="flex gap-3">
          <Button size="md" disabled={saving} onClick={handleSubmit}>
            {saving ? 'Saving…' : isEdit ? 'Save invoice' : 'Create invoice'}
          </Button>
          <Button size="md" variant="ghost" onClick={() => navigate(-1)}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
