import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../components/Button.tsx';
import { Container } from '../../components/Container.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { ScreenshotPlaceholder } from '../../components/ScreenshotPlaceholder.tsx';
import {
  ArrowRightIcon,
  CheckIcon,
  AuditIcon,
  AnalyticsIcon,
  CrmIcon,
  TaskIcon,
  AutomationIcon,
  AiIcon,
  WebsiteIcon,
  ShieldIcon,
  PuzzleIcon,
} from '../../components/icons.tsx';

const proofChips = ['9 core modules, 1 login', 'Live in minutes — no approval wait', 'Every action logged & auditable'];

const flagshipFeatures = [
  {
    icon: AuditIcon,
    eyebrow: 'Audits & website reviews',
    title: 'Catch what’s broken before your customers do',
    description:
      'Run structured audits across every website, page and piece of content your business owns. Nothing gets flagged and forgotten — every issue is tracked from discovery through to a named owner and a resolved date.',
    points: ['Guided audit workflows, not a spreadsheet of screenshots', 'Every issue tracked with an owner, from found to fixed', 'Historical comparisons prove things are actually improving'],
    outcome: 'Turns website health into a five-minute check-in, not a monthly fire-drill.',
    visual: 'Website audit scorecard',
  },
  {
    icon: AnalyticsIcon,
    eyebrow: 'Analytics & reporting',
    title: 'Stop screenshotting spreadsheets for stakeholders',
    description:
      'Every channel’s performance lands in one dashboard the whole team can read — not just whoever owns the export. Compare periods, break down by source and device, and share a link instead of a deck.',
    points: ['Custom date ranges & period-over-period comparisons', 'Traffic source & device breakdowns, no pivot tables', 'One shareable link that’s always current, never a stale PDF'],
    outcome: 'Replaces the Friday-afternoon reporting scramble with a dashboard everyone can already see.',
    visual: 'Analytics performance dashboard',
  },
  {
    icon: CrmIcon,
    eyebrow: 'CRM & customer management',
    title: 'Contacts, invoicing and renewals — one home, not three logins',
    description:
      'Every customer relationship in one record: who they are, what they’ve paid, what’s coming up, and every conversation that got them there. No more switching between a spreadsheet, an inbox and an invoicing tool.',
    points: ['Full contact & customer records in one place', 'Invoicing and payment tracking built in', 'Renewal dates and activity history, never chased from memory'],
    outcome: 'No more renewal dates buried in a spreadsheet nobody remembers to open.',
    visual: 'CRM contact & renewals view',
  },
];

const moreFeatures = [
  {
    icon: TaskIcon,
    title: 'Task & team management',
    description: 'Assign, track, and close out work with visibility for admins at every level.',
    points: ['Team-wide task boards', 'Due dates & ownership', 'Progress visible to admins'],
  },
  {
    icon: AutomationIcon,
    title: 'Automation & workflows',
    description: 'Cut repetitive admin with workflows triggered by the events your business already tracks.',
    points: ['Event-triggered workflows', 'Notification routing', 'No-code configuration'],
  },
  {
    icon: AiIcon,
    title: 'AI-assisted tools',
    description: 'Draft content, summarise reports, and get suggestions grounded in your own business data.',
    points: ['Content drafting assistance', 'Report summarisation', 'Grounded in your data, not generic'],
  },
  {
    icon: WebsiteIcon,
    title: 'Website administration',
    description: 'Keep pages, content, and marketing assets accurate across every site your team manages.',
    points: ['Content cleanse tracking', 'Duplicate detection', 'Bulk review workflows'],
  },
  {
    icon: ShieldIcon,
    title: 'Security & tenant isolation',
    description: 'Every organisation is a fully isolated tenant with role-based access control from day one.',
    points: ['Role-based permissions', 'Full audit logging', 'Logged, reviewable Support Mode'],
  },
  {
    icon: PuzzleIcon,
    title: 'Future modules',
    description: 'Enable new capability per organisation as it becomes available — no re-platforming required.',
    points: ['Modular by design', 'Enable modules per tenant', 'Grows with your business'],
  },
];

// IntersectionObserver-based reveal, one instance per element, so each fades
// up independently as it scrolls into view rather than everything animating
// at once on mount.
function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function FlagshipRow({ feature, index }: { feature: (typeof flagshipFeatures)[number]; index: number }) {
  const { ref, visible } = useRevealOnScroll<HTMLDivElement>();
  const Icon = feature.icon;
  const reversed = index % 2 === 1;

  return (
    <div
      ref={ref}
      className={`grid items-center gap-12 transition-all duration-700 lg:grid-cols-2 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
      }`}
    >
      <div className={reversed ? 'lg:order-2' : ''}>
        <div className="relative">
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-brand-500/10 blur-2xl transition-opacity duration-700"
            style={{ opacity: visible ? 1 : 0 }}
          />
          <ScreenshotPlaceholder label={feature.visual} />
        </div>
      </div>
      <div className={reversed ? 'lg:order-1' : ''}>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Icon />
        </div>
        <span className="mt-5 block text-xs font-semibold uppercase tracking-wide text-brand-600">{feature.eyebrow}</span>
        <h3 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">{feature.title}</h3>
        <p className="mt-4 text-base leading-relaxed text-ink-500">{feature.description}</p>
        <ul className="mt-5 flex flex-col gap-2.5">
          {feature.points.map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-sm text-ink-700">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
                <CheckIcon className="h-3 w-3" />
              </span>
              {point}
            </li>
          ))}
        </ul>
        <p className="mt-5 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm font-medium text-brand-700">
          {feature.outcome}
        </p>
      </div>
    </div>
  );
}

function MoreFeatureCard({ feature, index }: { feature: (typeof moreFeatures)[number]; index: number }) {
  const { ref, visible } = useRevealOnScroll<HTMLDivElement>();
  const Icon = feature.icon;

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${(index % 3) * 90}ms` : '0ms' }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white p-6 shadow-card transition-all duration-500 hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-xl hover:shadow-brand-500/10 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      }`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: 'radial-gradient(circle at 15% 0%, rgba(228,35,19,0.07), transparent 60%)' }}
      />

      <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-all duration-300 group-hover:-rotate-3 group-hover:scale-110 group-hover:bg-brand-500 group-hover:text-white group-hover:shadow-lg group-hover:shadow-brand-500/30">
        <Icon />
      </div>
      <h3 className="relative mt-4 text-lg font-semibold text-ink-900 transition-colors duration-300 group-hover:text-brand-600">
        {feature.title}
      </h3>
      <p className="relative mt-2 text-sm leading-relaxed text-ink-500">{feature.description}</p>
      <ul className="relative mt-4 flex flex-col gap-2">
        {feature.points.map((point) => (
          <li key={point} className="flex items-start gap-2 text-sm text-ink-600">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500 transition-all duration-300 group-hover:w-3" />
            {point}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RevealSection({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { ref, visible } = useRevealOnScroll<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'} ${className}`}
    >
      {children}
    </div>
  );
}

export default function Features() {
  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 py-24">
        <div
          aria-hidden
          className="animate-float-slow pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl"
        />
        <div
          aria-hidden
          className="animate-float-slow-reverse pointer-events-none absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-brand-500/10 blur-3xl"
        />
        <Container className="relative flex flex-col items-center gap-6 text-center">
          <span className="animate-fade-up rounded-full border border-ink-700 bg-ink-800 px-4 py-1.5 text-xs font-medium text-ink-200">
            Platform features
          </span>
          <h1
            className="animate-fade-up max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl"
            style={{ animationDelay: '80ms' }}
          >
            Everything your operations team is currently paying five tools for — in one
          </h1>
          <p className="animate-fade-up max-w-xl text-lg text-ink-300" style={{ animationDelay: '160ms' }}>
            From audits to AI, Virelo is built as a single platform rather than a bundle of disconnected apps that
            barely talk to each other.
          </p>
          <div className="animate-fade-up flex flex-wrap justify-center gap-3" style={{ animationDelay: '240ms' }}>
            {proofChips.map((chip) => (
              <span
                key={chip}
                className="flex items-center gap-2 rounded-full border border-ink-700 bg-ink-800/60 px-4 py-2 text-xs font-medium text-ink-200"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                {chip}
              </span>
            ))}
          </div>
          <div className="animate-fade-up mt-2" style={{ animationDelay: '320ms' }}>
            <Button to="/signup" size="lg" className="group">
              Sign up
              <ArrowRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          </div>
        </Container>
      </section>

      <section className="py-24">
        <Container className="flex flex-col gap-24">
          {flagshipFeatures.map((feature, index) => (
            <FlagshipRow key={feature.title} feature={feature} index={index} />
          ))}
        </Container>
      </section>

      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-16">
          <RevealSection className="flex flex-col items-center">
            <SectionHeading
              eyebrow="And everything else"
              title="The rest of the toolkit that keeps operations running"
              subtitle="Enabled per organisation, no re-platforming required — turn on what your team actually needs."
            />
          </RevealSection>
          <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {moreFeatures.map((feature, index) => (
              <MoreFeatureCard key={feature.title} feature={feature} index={index} />
            ))}
          </div>
        </Container>
      </section>

      <section className="py-24">
        <RevealSection>
          <Container className="grid items-center gap-16 lg:grid-cols-2">
            <div className="relative">
              <div aria-hidden className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-brand-500/10 blur-2xl" />
              <ScreenshotPlaceholder label="Platform admin dashboard" />
            </div>
            <div className="flex flex-col gap-6">
              <SectionHeading align="left" eyebrow="Built for platform owners" title="Oversee, provision, and support every organisation from one dashboard" />
              <p className="text-ink-500">
                Businesses sign themselves up and start working immediately — no approval queue to manage. See every
                tenant, invite administrators, and step into Support Mode when a business needs help — all logged, all
                auditable.
              </p>
              <Button to="/signup" size="md" className="group w-fit">
                Sign up
                <ArrowRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </div>
          </Container>
        </RevealSection>
      </section>

      <section className="bg-ink-900 py-24">
        <RevealSection>
          <Container className="flex flex-col items-center gap-6 text-center">
            <h2 className="max-w-xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Every tool above. One login. No approval wait.
            </h2>
            <p className="max-w-lg text-ink-300">Create your account and you&rsquo;re working in it in under a minute.</p>
            <Button to="/signup" size="lg" className="group">
              Sign up
              <ArrowRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          </Container>
        </RevealSection>
      </section>
    </>
  );
}
