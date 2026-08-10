import { Button } from '../../components/Button.tsx';
import { Container } from '../../components/Container.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { FeatureCard } from '../../components/FeatureCard.tsx';
import { PricingCard } from '../../components/PricingCard.tsx';
import { FaqAccordion } from '../../components/FaqAccordion.tsx';
import { ScreenshotPlaceholder } from '../../components/ScreenshotPlaceholder.tsx';
import { SavingsCalculator } from '../../components/SavingsCalculator.tsx';
import { MarketingHealthCheck } from '../../components/MarketingHealthCheck.tsx';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import {
  ArrowRightIcon,
  AuditIcon,
  AnalyticsIcon,
  CrmIcon,
  TaskIcon,
  AutomationIcon,
  AiIcon,
  WebsiteIcon,
  MegaphoneIcon,
  MailIcon,
  CheckIcon,
  CreditCardIcon,
  ClockIcon,
  GridIcon,
  ShieldIcon,
  LockIcon,
  UsersIcon,
} from '../../components/icons.tsx';
import {
  heroBenefits,
  founderStory,
  painPoints,
  whyChooseVirelo,
  howItWorksSteps,
  hubDiagramOutputs,
  useCases,
  homeFeatures,
  integrationLogos,
  costStackItems,
  costStackVirelo,
  trustPoints,
  pricingPlans,
  faqEntries,
  type OutcomeIcon,
  type TrustIcon,
  type UseCaseIcon,
} from '../../content/marketing.ts';

const featureIcons = {
  audit: AuditIcon,
  analytics: AnalyticsIcon,
  crm: CrmIcon,
  task: TaskIcon,
  automation: AutomationIcon,
  ai: AiIcon,
  website: WebsiteIcon,
  megaphone: MegaphoneIcon,
  mail: MailIcon,
} as const;

const outcomeIcons: Record<OutcomeIcon, typeof CreditCardIcon> = {
  money: CreditCardIcon,
  time: ClockIcon,
  growth: AnalyticsIcon,
  unified: GridIcon,
};

const trustIcons: Record<TrustIcon, typeof ShieldIcon> = {
  shield: ShieldIcon,
  lock: LockIcon,
  audit: AuditIcon,
  users: UsersIcon,
};

const useCaseIcons: Record<UseCaseIcon, typeof GridIcon> = {
  megaphone: MegaphoneIcon,
  grid: GridIcon,
  users: UsersIcon,
  automation: AutomationIcon,
};

const costStackTotal = costStackItems.reduce((sum, item) => sum + item.monthlyCost, 0);
const costStackSavings = costStackTotal - costStackVirelo.monthlyCost;
const currency = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-900">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(228,35,19,0.25),transparent_55%)]" />
        <Container className="relative flex flex-col items-center gap-8 py-24 text-center sm:py-32">
          <span className="rounded-full border border-ink-700 bg-ink-800 px-4 py-1.5 text-xs font-medium text-ink-200">
            Now accepting new businesses by invitation
          </span>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Save Time. Reduce Costs. <span className="text-brand-500">Grow Faster.</span>
          </h1>
          <p className="max-w-2xl text-lg font-medium text-ink-200">
            Reduce marketing costs, save staff time and grow your business — from one platform.
          </p>
          <p className="max-w-xl text-base text-ink-300">
            Virelo brings your marketing, analytics, content, automation and business insights together in one place,
            helping you save time, reduce operational costs and make better decisions faster.
          </p>

          <ul className="grid w-full max-w-2xl gap-3 text-left sm:grid-cols-2">
            {heroBenefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5 text-sm text-ink-200">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
                  <CheckIcon className="h-3 w-3" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button to="/request-access" size="lg">
              Request access
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
            <Button href="#savings-calculator" variant="ghost" size="lg" className="border-ink-700 text-white hover:bg-ink-800">
              Calculate your savings
            </Button>
          </div>
          <p className="text-xs text-ink-500">No self-serve signup — every business is reviewed before onboarding.</p>
        </Container>
        <Container className="relative pb-24">
          <ScreenshotPlaceholder label="Virelo platform overview dashboard" />
        </Container>
      </section>

      {/* Problem */}
      <section className="py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="The problem"
            title="Marketing and operations are scattered across too many tools"
            subtitle="Most businesses are paying for tools, agencies and manual processes that don’t talk to each other — and losing time and money because of it."
          />
          <div className="grid w-full gap-6 sm:grid-cols-3">
            {painPoints.map((point) => (
              <div key={point.title} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                <h3 className="text-base font-semibold text-ink-900">{point.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{point.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Why Businesses Choose Virelo */}
      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="Why businesses choose Virelo"
            title="Built to save money, save time, and grow your business"
          />
          <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyChooseVirelo.map((item) => {
              const Icon = outcomeIcons[item.icon];
              return <FeatureCard key={item.title} icon={<Icon />} title={item.title} description={item.body} />;
            })}
          </div>
        </Container>
      </section>

      {/* Cost savings calculator */}
      <section id="savings-calculator" className="py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="Calculate your savings"
            title="How much could Virelo save your business?"
            subtitle="Estimate your potential savings based on your team size and the time you currently spend on manual reporting and admin."
          />
          <SavingsCalculator />
        </Container>
      </section>

      {/* Cost stack comparison */}
      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-12">
          <SectionHeading
            eyebrow="The old way vs. Virelo"
            title="What you're probably paying for right now"
            subtitle="Illustrative typical costs for the standalone tools Virelo replaces — actual pricing varies by provider and plan."
          />
          <div className="w-full overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 bg-ink-50 text-ink-500">
                  <th className="px-6 py-3 font-medium">What you need</th>
                  <th className="px-6 py-3 font-medium">Typical cost without Virelo</th>
                  <th className="px-6 py-3 font-medium">With Virelo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {costStackItems.map((item) => (
                  <tr key={item.label}>
                    <td className="px-6 py-3.5 text-ink-900">{item.label}</td>
                    <td className="px-6 py-3.5 text-ink-500">{currency.format(item.monthlyCost)}/mo</td>
                    <td className="px-6 py-3.5 font-medium text-emerald-600">Included</td>
                  </tr>
                ))}
                <tr className="bg-ink-50/60 font-semibold text-ink-900">
                  <td className="px-6 py-4">Total</td>
                  <td className="px-6 py-4">{currency.format(costStackTotal)}/mo</td>
                  <td className="px-6 py-4 text-brand-600">
                    From {currency.format(costStackVirelo.monthlyCost)}/mo ({costStackVirelo.planName})
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-center text-sm text-ink-500">
            That&rsquo;s up to <span className="font-semibold text-ink-900">{currency.format(costStackSavings)}/month</span>{' '}
            (over <span className="font-semibold text-ink-900">{currency.format(costStackSavings * 12)}/year</span>) back in your
            budget.
          </p>
        </Container>
      </section>

      {/* What is Virelo / how it works */}
      <section className="py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="What is Virelo?"
            title="One platform for your marketing, analytics and business operations"
            subtitle="Virelo is an AI-powered business and marketing operations platform that helps organisations connect their tools, automate repetitive work, and gain insights from all their business data in one place."
          />
          <div className="grid w-full gap-8 sm:grid-cols-3">
            {howItWorksSteps.map((step, i) => (
              <div key={step.title} className="flex flex-col items-center gap-4 text-center sm:items-start sm:text-left">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-ink-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Everything in one place — visual hub diagram */}
      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-12">
          <SectionHeading
            eyebrow="See it in action"
            title="Everything your business runs on, in one place"
            subtitle="Connect the tools you already use. Virelo becomes the single hub they all flow through."
          />
          <div className="flex w-full flex-col items-center gap-4">
            <div className="flex flex-wrap justify-center gap-3">
              {integrationLogos.slice(0, 8).map((logo) => (
                <div key={logo.slug} className="flex items-center gap-2 rounded-full border border-ink-100 bg-white py-2 pl-2 pr-4 shadow-card">
                  <BrandIcon name={logo.name} slug={logo.slug} size="sm" />
                  <span className="text-xs font-medium text-ink-600">{logo.name}</span>
                </div>
              ))}
            </div>
            <ArrowRightIcon className="h-6 w-6 rotate-90 text-ink-300" />
            <div className="rounded-2xl bg-ink-900 px-10 py-5 text-xl font-bold tracking-tight text-white shadow-lg">
              VIRELO
            </div>
            <ArrowRightIcon className="h-6 w-6 rotate-90 text-ink-300" />
            <div className="flex flex-wrap justify-center gap-3">
              {hubDiagramOutputs.map((output) => (
                <span key={output} className="rounded-full bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700">
                  {output}
                </span>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Features */}
      <section className="py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="Built for marketing teams"
            title="Everything you need to run and grow your marketing"
            subtitle="From campaign reporting to AI-assisted content, Virelo covers the tools marketers rely on every day."
          />
          <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {homeFeatures.map((feature) => {
              const Icon = featureIcons[feature.icon];
              return <FeatureCard key={feature.title} icon={<Icon />} title={feature.title} description={feature.description} />;
            })}
          </div>
        </Container>
      </section>

      {/* Use cases */}
      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading eyebrow="Who it's for" title="What can Virelo help you do?" />
          <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {useCases.map((item) => {
              const Icon = useCaseIcons[item.icon];
              return <FeatureCard key={item.audience} icon={<Icon />} title={item.audience} description={item.body} />;
            })}
          </div>
        </Container>
      </section>

      {/* Integrations */}
      <section className="py-24">
        <Container className="flex flex-col items-center gap-12">
          <SectionHeading
            eyebrow="Connects with your stack"
            title="Works with the tools you already use"
            subtitle="Connect once with secure, official OAuth logins — no API keys or developer credentials required."
          />
          <div className="grid w-full grid-cols-3 gap-6 sm:grid-cols-5">
            {integrationLogos.map((logo) => (
              <div key={logo.slug} className="flex flex-col items-center gap-3 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
                <BrandIcon name={logo.name} slug={logo.slug} />
                <span className="text-xs font-medium text-ink-500">{logo.name}</span>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Trust / security */}
      <section className="bg-ink-50 py-16">
        <Container>
          <div className="grid gap-8 rounded-2xl border border-ink-100 bg-white p-8 shadow-card sm:grid-cols-2 lg:grid-cols-4">
            {trustPoints.map((point) => {
              const Icon = trustIcons[point.icon];
              return (
                <div key={point.title} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink-900">{point.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-500">{point.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Why we built Virelo */}
      <section className="py-24">
        <Container className="mx-auto flex max-w-3xl flex-col items-center gap-8 text-center">
          <SectionHeading eyebrow="Why we built this" title="Why We Built Virelo" />
          <p className="text-lg leading-relaxed text-ink-600">{founderStory.body}</p>
          <div className="grid w-full gap-4 sm:grid-cols-2">
            {founderStory.credentials.map((item) => (
              <div key={item} className="flex items-center gap-2.5 rounded-lg border border-ink-100 bg-white px-4 py-3 text-left text-sm text-ink-700 shadow-card">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
                  <CheckIcon className="h-3 w-3" />
                </span>
                {item}
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Marketing Health Check */}
      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="Free marketing health check"
            title="How healthy is your marketing right now?"
            subtitle="Answer six quick questions and get an instant score, plus the gaps that are likely costing you time and money."
          />
          <MarketingHealthCheck />
        </Container>
      </section>

      {/* Pricing summary */}
      <section className="py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="Simple pricing"
            title="Plans that pay for themselves"
            subtitle="Every plan starts with a Request Access review — see the full breakdown on the pricing page."
          />
          <div className="grid w-full gap-6 lg:grid-cols-3">
            {pricingPlans.map((plan) => (
              <PricingCard key={plan.name} {...plan} />
            ))}
          </div>
          <Button to="/pricing" variant="ghost" size="md">
            Compare all plan details
            <ArrowRightIcon className="h-4 w-4" />
          </Button>
        </Container>
      </section>

      {/* FAQ summary */}
      <section className="bg-ink-50 py-24">
        <Container className="mx-auto max-w-3xl">
          <SectionHeading eyebrow="Questions" title="Frequently asked questions" />
          <div className="mt-12">
            <FaqAccordion items={faqEntries.slice(0, 5)} />
          </div>
          <div className="mt-8 text-center">
            <Button to="/faq" variant="ghost" size="md">
              See all FAQs
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="bg-ink-900 py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <h2 className="max-w-xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Save Time. Reduce Costs. Grow Faster.
          </h2>
          <p className="max-w-lg text-ink-300">
            Tell us about your business and we&rsquo;ll show you how Virelo can save your team time and money.
          </p>
          <Button to="/request-access" size="lg">
            Request access
            <ArrowRightIcon className="h-4 w-4" />
          </Button>
        </Container>
      </section>
    </>
  );
}
