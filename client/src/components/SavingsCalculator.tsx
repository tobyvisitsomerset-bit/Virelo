import { useState } from 'react';

// Illustrative assumption, shown to the visitor rather than hidden — Virelo
// automation is assumed to remove roughly 40% of manual reporting/admin
// time. Not a guarantee, just makes the estimate feel honest rather than
// like an arbitrary big number.
const AUTOMATION_SAVINGS_RATE = 0.4;
const WEEKS_PER_MONTH = 4.33;
const WEEKS_PER_YEAR = 52;
const HOURS_PER_WORKING_WEEK = 40;

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(value);
}

function formatNumber(value: number, maximumFractionDigits = 0) {
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits }).format(value);
}

function NumberField({
  label,
  hint,
  value,
  onChange,
  prefix,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-ink-700">{label}</label>
      <div className="relative mt-1.5">
        {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-400">{prefix}</span>}
        <input
          type="number"
          min={0}
          value={value}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          className={`w-full rounded-lg border border-ink-200 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 ${prefix ? 'pl-7 pr-3' : 'px-3'}`}
        />
      </div>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </div>
  );
}

export function SavingsCalculator() {
  const [teamSize, setTeamSize] = useState(5);
  const [hourlyCost, setHourlyCost] = useState(20);
  const [hoursPerWeek, setHoursPerWeek] = useState(6);

  const weeklyHoursSaved = teamSize * hoursPerWeek * AUTOMATION_SAVINGS_RATE;
  const weeklySavings = weeklyHoursSaved * hourlyCost;
  const monthlySavings = weeklySavings * WEEKS_PER_MONTH;
  const annualSavings = weeklySavings * WEEKS_PER_YEAR;
  const annualHoursSaved = weeklyHoursSaved * WEEKS_PER_YEAR;
  const workingWeeksRecovered = annualHoursSaved / HOURS_PER_WORKING_WEEK;

  return (
    <div className="grid w-full gap-8 rounded-3xl border border-ink-100 bg-white p-8 shadow-card lg:grid-cols-2 lg:p-12">
      <div className="flex flex-col gap-6">
        <NumberField
          label="Team size"
          hint="People involved in marketing, reporting or admin."
          value={teamSize}
          onChange={setTeamSize}
        />
        <NumberField label="Average hourly staff cost" prefix="£" value={hourlyCost} onChange={setHourlyCost} />
        <NumberField
          label="Hours per week on manual reporting, marketing or admin"
          value={hoursPerWeek}
          onChange={setHoursPerWeek}
        />
      </div>

      <div className="flex flex-col justify-center gap-6 rounded-2xl bg-ink-900 p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Estimated savings with Virelo</p>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-2xl font-bold text-white sm:text-3xl">{formatCurrency(weeklySavings)}</p>
            <p className="mt-1 text-xs text-ink-400">Weekly</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-brand-500 sm:text-3xl">{formatCurrency(monthlySavings)}</p>
            <p className="mt-1 text-xs text-ink-400">Monthly</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white sm:text-3xl">{formatCurrency(annualSavings)}</p>
            <p className="mt-1 text-xs text-ink-400">Annually</p>
          </div>
        </div>
        <p className="text-sm font-medium text-white">
          That&rsquo;s also{' '}
          <span className="text-brand-500">{formatNumber(annualHoursSaved)} staff hours</span> —{' '}
          <span className="text-brand-500">{formatNumber(workingWeeksRecovered, 1)} working weeks</span> — given back to your
          team every year.
        </p>
        <p className="text-[11px] leading-relaxed text-ink-500">
          Estimate assumes Virelo automation removes roughly 40% of manual reporting and admin time, based on a 40-hour working
          week. Actual savings vary by business.
        </p>
      </div>
    </div>
  );
}
