import { Container } from '../../components/Container.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { PricingCard } from '../../components/PricingCard.tsx';
import { FaqAccordion } from '../../components/FaqAccordion.tsx';
import { pricingPlans, faqEntries } from '../../content/marketing.ts';

const pricingFaqs = faqEntries.filter((entry) => ['Can I change plans later?', 'Do you offer a free trial?', 'How does Request Access work?'].includes(entry.question));

export default function Pricing() {
  return (
    <>
      <section className="bg-ink-900 py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <span className="rounded-full border border-ink-700 bg-ink-800 px-4 py-1.5 text-xs font-medium text-ink-200">
            Pricing
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Plans that grow with your business
          </h1>
          <p className="max-w-xl text-lg text-ink-300">
            Every plan begins with a Request Access review, so pricing reflects what your organisation actually needs.
          </p>
        </Container>
      </section>

      <section className="py-24">
        <Container className="grid gap-6 lg:grid-cols-3">
          {pricingPlans.map((plan) => (
            <PricingCard key={plan.name} {...plan} />
          ))}
        </Container>
      </section>

      <section className="bg-ink-50 py-24">
        <Container>
          <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-ink-500">
                  <th className="px-6 py-4 font-medium">Feature</th>
                  {pricingPlans.map((plan) => (
                    <th key={plan.name} className="px-6 py-4 font-medium">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {[
                  { feature: 'Team members', values: ['Up to 5', 'Up to 25', 'Unlimited'] },
                  { feature: 'Connected integrations', values: ['1', 'Unlimited', 'Unlimited'] },
                  { feature: 'Guided onboarding', values: ['—', 'Included', 'Dedicated'] },
                  { feature: 'Support', values: ['Email', 'Priority', 'Dedicated + SLA'] },
                  { feature: 'Support Mode audit history', values: ['Included', 'Included', 'Included'] },
                ].map((row) => (
                  <tr key={row.feature}>
                    <td className="px-6 py-4 font-medium text-ink-900">{row.feature}</td>
                    {row.values.map((value, i) => (
                      <td key={i} className="px-6 py-4 text-ink-600">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>

      <section className="py-24">
        <Container className="mx-auto max-w-3xl">
          <SectionHeading eyebrow="Pricing questions" title="Common questions about billing" />
          <div className="mt-12">
            <FaqAccordion items={pricingFaqs} />
          </div>
        </Container>
      </section>
    </>
  );
}
