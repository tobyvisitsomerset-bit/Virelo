import { Button } from '../../components/Button.tsx';
import { Container } from '../../components/Container.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { FeatureCard } from '../../components/FeatureCard.tsx';
import { TestimonialCard } from '../../components/TestimonialCard.tsx';
import { PricingCard } from '../../components/PricingCard.tsx';
import { FaqAccordion } from '../../components/FaqAccordion.tsx';
import { ScreenshotPlaceholder } from '../../components/ScreenshotPlaceholder.tsx';
import { ArrowRightIcon, AuditIcon, AnalyticsIcon, CrmIcon, TaskIcon, AutomationIcon, AiIcon } from '../../components/icons.tsx';
import { homeFeatures, testimonials, pricingPlans, faqEntries } from '../../content/marketing.ts';

const featureIcons = { audit: AuditIcon, analytics: AnalyticsIcon, crm: CrmIcon, task: TaskIcon, automation: AutomationIcon, ai: AiIcon } as const;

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
            Run your whole business <span className="text-brand-500">in one place</span>
          </h1>
          <p className="max-w-xl text-lg text-ink-300">
            Virelo brings audits, analytics, CRM, tasks, and AI tools together in a single operations platform built to
            scale with your organisation.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button to="/request-access" size="lg">
              Request access
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
            <Button to="/features" variant="ghost" size="lg" className="border-ink-700 text-white hover:bg-ink-800">
              Explore features
            </Button>
          </div>
          <p className="text-xs text-ink-500">No self-serve signup — every business is reviewed before onboarding.</p>
        </Container>
        <Container className="relative pb-24">
          <ScreenshotPlaceholder label="Virelo platform overview dashboard" />
        </Container>
      </section>

      {/* Value prop / logos strip */}
      <section className="border-b border-ink-100 py-12">
        <Container>
          <p className="text-center text-sm font-medium uppercase tracking-wide text-ink-400">
            Built for marketing teams and growing businesses who want every tool in one place
          </p>
        </Container>
      </section>

      {/* Feature highlights */}
      <section className="py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading
            eyebrow="Everything, connected"
            title="One platform for the tools your team already juggles"
            subtitle="Stop stitching spreadsheets, inboxes, and point solutions together. Virelo gives every part of your operation a shared home."
          />
          <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {homeFeatures.map((feature) => {
              const Icon = featureIcons[feature.icon];
              return <FeatureCard key={feature.title} icon={<Icon />} title={feature.title} description={feature.description} />;
            })}
          </div>
        </Container>
      </section>

      {/* Benefits with screenshot */}
      <section className="bg-ink-50 py-24">
        <Container className="grid items-center gap-16 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <SectionHeading
              align="left"
              eyebrow="Why teams switch"
              title="Give every team member the right level of access, automatically"
            />
            <ul className="flex flex-col gap-5">
              {[
                {
                  title: 'Approval-based onboarding',
                  body: 'Every business is reviewed before it gets access — no anonymous accounts, no surprise sign-ups.',
                },
                {
                  title: 'Role-based by design',
                  body: 'Tenant Admins manage their own organisation. Tenant Users only see what has been made available to them.',
                },
                {
                  title: 'Full audit trail',
                  body: 'Every action — including support sessions from our team — is logged and reviewable, always.',
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-4">
                  <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">
                    &#10003;
                  </span>
                  <div>
                    <p className="font-semibold text-ink-900">{item.title}</p>
                    <p className="mt-1 text-sm text-ink-500">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <ScreenshotPlaceholder label="Tenant user management screen" />
        </Container>
      </section>

      {/* Testimonials */}
      <section className="py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading eyebrow="Trusted by teams" title="What early customers are saying" />
          <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((testimonial) => (
              <TestimonialCard key={testimonial.name} {...testimonial} />
            ))}
          </div>
        </Container>
      </section>

      {/* Pricing summary */}
      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-16">
          <SectionHeading eyebrow="Simple pricing" title="Plans that grow with your business" subtitle="Every plan starts with a Request Access review — see the full breakdown on the pricing page." />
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
      <section className="py-24">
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
            Ready to bring your operations into one platform?
          </h2>
          <p className="max-w-lg text-ink-300">
            Tell us about your business and we&rsquo;ll review your request within a few business days.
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
