import { useState } from 'react';
import type { CostStackItem } from '../content/marketing.ts';

const currency = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

type Row = CostStackItem & { checked: boolean };

export function CostStackCalculator({ items, virelo }: { items: CostStackItem[]; virelo: { planName: string; monthlyCost: number } }) {
  // Starts pre-checked with the illustrative defaults so the section isn't
  // empty on first paint, but every row is editable/removable — the total
  // below is always computed from what the visitor actually has ticked and
  // entered, not from the fixed defaults.
  const [rows, setRows] = useState<Row[]>(items.map((item) => ({ ...item, checked: true })));

  function toggle(label: string) {
    setRows((prev) => prev.map((r) => (r.label === label ? { ...r, checked: !r.checked } : r)));
  }

  function setCost(label: string, monthlyCost: number) {
    setRows((prev) => prev.map((r) => (r.label === label ? { ...r, monthlyCost } : r)));
  }

  const total = rows.filter((r) => r.checked).reduce((sum, r) => sum + r.monthlyCost, 0);
  const savings = Math.max(0, total - virelo.monthlyCost);
  const anyChecked = rows.some((r) => r.checked);

  return (
    <div className="w-full">
      <div className="w-full overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50 text-ink-500">
              <th className="w-10 px-6 py-3"></th>
              <th className="px-3 py-3 font-medium">Tool in your current stack</th>
              <th className="px-6 py-3 font-medium">What you pay/mo</th>
              <th className="px-6 py-3 font-medium">With Virelo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.map((row) => (
              <tr key={row.label} className={row.checked ? undefined : 'opacity-40'}>
                <td className="px-6 py-3.5">
                  <input
                    type="checkbox"
                    checked={row.checked}
                    onChange={() => toggle(row.label)}
                    className="h-4 w-4 rounded border-ink-300 text-brand-500 focus:ring-brand-500"
                    aria-label={`Include ${row.label} in the comparison`}
                  />
                </td>
                <td className="px-3 py-3.5 text-ink-900">{row.label}</td>
                <td className="px-6 py-3.5">
                  <div className="relative w-28">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-ink-400">£</span>
                    <input
                      type="number"
                      min={0}
                      disabled={!row.checked}
                      value={row.monthlyCost}
                      onChange={(e) => setCost(row.label, Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-lg border border-ink-200 py-1.5 pl-5 pr-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 disabled:bg-ink-50"
                    />
                  </div>
                </td>
                <td className="px-6 py-3.5 font-medium text-emerald-600">Included</td>
              </tr>
            ))}
            <tr className="bg-ink-50/60 font-semibold text-ink-900">
              <td className="px-6 py-4" colSpan={2}>
                Your total
              </td>
              <td className="px-6 py-4">{currency.format(total)}/mo</td>
              <td className="px-6 py-4 text-brand-600">
                From {currency.format(virelo.monthlyCost)}/mo ({virelo.planName})
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {anyChecked ? (
        <p className="mt-6 text-center text-sm text-ink-500">
          Based on what you&rsquo;ve entered above, that&rsquo;s up to{' '}
          <span className="font-semibold text-ink-900">{currency.format(savings)}/month</span> (over{' '}
          <span className="font-semibold text-ink-900">{currency.format(savings * 12)}/year</span>) back in your budget.
        </p>
      ) : (
        <p className="mt-6 text-center text-sm text-ink-400">Tick the tools you currently pay for to see your own comparison.</p>
      )}
      <p className="mx-auto mt-3 max-w-2xl text-center text-xs leading-relaxed text-ink-400">
        The amounts above are example starting points, not verified market pricing — edit them to match what you actually pay.
        Every business's stack and costs are different, so treat this as a rough guide rather than a quote.
      </p>
    </div>
  );
}
