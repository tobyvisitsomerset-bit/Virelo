import { Button } from './Button.tsx';
import { CheckIcon } from './icons.tsx';

export type PricingPlan = {
  name: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  highlighted?: boolean;
  cta?: string;
};

export function PricingCard({ name, price, period = '/month', description, features, highlighted, cta = 'Request access' }: PricingPlan) {
  return (
    <div
      className={`flex flex-col rounded-2xl border p-8 ${
        highlighted ? 'border-ink-900 bg-ink-900 text-white shadow-lg' : 'border-ink-100 bg-white shadow-card'
      }`}
    >
      {highlighted && (
        <span className="mb-4 inline-block w-fit rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          Most popular
        </span>
      )}
      <h3 className={`text-lg font-semibold ${highlighted ? 'text-white' : 'text-ink-900'}`}>{name}</h3>
      <p className={`mt-2 text-sm ${highlighted ? 'text-ink-300' : 'text-ink-500'}`}>{description}</p>
      <div className="mt-6 flex items-baseline gap-1">
        <span className="text-4xl font-bold tracking-tight">{price}</span>
        {price !== 'Custom' && <span className={highlighted ? 'text-ink-300' : 'text-ink-500'}>{period}</span>}
      </div>

      <ul className="mt-8 flex flex-1 flex-col gap-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm">
            <CheckIcon className={`mt-0.5 h-4 w-4 shrink-0 ${highlighted ? 'text-brand-400' : 'text-brand-500'}`} />
            <span className={highlighted ? 'text-ink-200' : 'text-ink-600'}>{feature}</span>
          </li>
        ))}
      </ul>

      <Button to="/request-access" variant={highlighted ? 'primary' : 'secondary'} size="md" className="mt-8 w-full">
        {cta}
      </Button>
    </div>
  );
}
