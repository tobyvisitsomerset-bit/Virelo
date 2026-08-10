import { useCallback, useEffect, useState } from 'react';
import { api, type CrmSettings as CrmSettingsData, type CrmTier } from '../../lib/api.ts';
import { formatMoney } from '../../lib/format.ts';
import { Button } from '../../components/Button.tsx';

export default function CrmSettings() {
  const [settings, setSettings] = useState<CrmSettingsData | null>(null);
  const [tiers, setTiers] = useState<CrmTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showTierForm, setShowTierForm] = useState(false);
  const [tierForm, setTierForm] = useState({ name: '', priceCents: 0, billingPeriod: 'annual' as 'annual' | 'monthly' | 'one_off' });

  const load = useCallback(async () => {
    const [settingsResult, tiersResult] = await Promise.all([api.crmSettings(), api.crmTiers()]);
    setSettings(settingsResult.settings);
    setTiers(tiersResult.tiers);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleField(field: keyof CrmSettingsData, value: string) {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
  }

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    try {
      await api.updateCrmSettings({
        orgName: settings.orgName,
        invoiceAddress: settings.invoiceAddress,
        invoiceEmail: settings.invoiceEmail,
        vatNumber: settings.vatNumber,
        vatRatePercent: settings.vatRatePercent,
        invoicePrefix: settings.invoicePrefix,
        paymentTerms: settings.paymentTerms,
        bankDetails: settings.bankDetails,
        defaultInvoiceNotes: settings.defaultInvoiceNotes,
        brandColor: settings.brandColor,
        companyRegistrationNumber: settings.companyRegistrationNumber,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTier() {
    if (!tierForm.name.trim()) return;
    await api.createCrmTier(tierForm);
    setTierForm({ name: '', priceCents: 0, billingPeriod: 'annual' });
    setShowTierForm(false);
    await load();
  }

  async function handleDeleteTier(id: string) {
    try {
      await api.deleteCrmTier(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete tier');
    }
  }

  if (loading || !settings) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">CRM settings</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-sm font-semibold text-ink-900">Organisation & invoicing</p>
          <div className="mt-3 space-y-3">
            <Field label="Organisation name" value={settings.orgName ?? ''} onChange={(v) => handleField('orgName', v)} />
            <div>
              <label className="text-xs font-medium text-ink-500">Invoice address</label>
              <textarea value={settings.invoiceAddress ?? ''} onChange={(e) => handleField('invoiceAddress', e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
            </div>
            <Field label="Invoice email" value={settings.invoiceEmail ?? ''} onChange={(v) => handleField('invoiceEmail', v)} />
            <Field label="VAT number" value={settings.vatNumber ?? ''} onChange={(v) => handleField('vatNumber', v)} />
            <Field label="VAT rate %" value={settings.vatRatePercent} onChange={(v) => handleField('vatRatePercent', v)} />
            <Field label="Invoice number prefix" value={settings.invoicePrefix} onChange={(v) => handleField('invoicePrefix', v)} />
            <Field label="Default payment terms" value={settings.paymentTerms ?? ''} onChange={(v) => handleField('paymentTerms', v)} />
            <div>
              <label className="text-xs font-medium text-ink-500">Bank details (shown on invoice PDFs)</label>
              <textarea value={settings.bankDetails ?? ''} onChange={(e) => handleField('bankDetails', e.target.value)} rows={4} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
            </div>
            <Field label="Company registration number" value={settings.companyRegistrationNumber ?? ''} onChange={(v) => handleField('companyRegistrationNumber', v)} />
          </div>
          <Button size="md" className="mt-4" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving…' : 'Save settings'}
          </Button>
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Tiers</p>
            <button type="button" onClick={() => setShowTierForm((s) => !s)} className="text-xs font-medium text-brand-600 hover:text-brand-700">
              {showTierForm ? 'Cancel' : '+ Add tier'}
            </button>
          </div>
          {showTierForm && (
            <div className="space-y-2 border-b border-ink-100 px-6 py-3">
              <input placeholder="Tier name" value={tierForm.name} onChange={(e) => setTierForm({ ...tierForm, name: e.target.value })} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Price £"
                  value={tierForm.priceCents / 100}
                  onChange={(e) => setTierForm({ ...tierForm, priceCents: Math.round(Number(e.target.value) * 100) })}
                  className="flex-1 rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <select
                  value={tierForm.billingPeriod}
                  onChange={(e) => setTierForm({ ...tierForm, billingPeriod: e.target.value as typeof tierForm.billingPeriod })}
                  className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
                >
                  <option value="annual">Annual</option>
                  <option value="monthly">Monthly</option>
                  <option value="one_off">One-off</option>
                </select>
              </div>
              <Button size="md" onClick={handleAddTier}>
                Add tier
              </Button>
            </div>
          )}
          {tiers.length === 0 ? (
            <p className="px-6 py-4 text-sm text-ink-400">No tiers yet.</p>
          ) : (
            <div className="divide-y divide-ink-100">
              {tiers.map((tier) => (
                <div key={tier.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink-900">{tier.name}</p>
                    <p className="text-xs text-ink-500">
                      {formatMoney(tier.priceCents)} / {tier.billingPeriod}
                    </p>
                  </div>
                  <button type="button" onClick={() => handleDeleteTier(tier.id)} className="text-xs font-medium text-red-600 hover:text-red-700">
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs font-medium text-ink-500">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
    </div>
  );
}
