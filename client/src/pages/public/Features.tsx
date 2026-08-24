import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button.tsx';
import { Container } from '../../components/Container.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { ScreenshotPlaceholder } from '../../components/ScreenshotPlaceholder.tsx';
import { ArrowRightIcon, AuditIcon, AnalyticsIcon, CrmIcon, TaskIcon, AutomationIcon, AiIcon, WebsiteIcon, ShieldIcon, PuzzleIcon } from '../../components/icons.tsx';

const featureGroups = [
  {
    icon: AuditIcon,
    title: 'Audits & website reviews',
    description: 'Run structured audits across websites, pages, and content, with every issue tracked from discovery through to resolution.',
    points: ['Guided audit workflows', 'Issue tracking with ownership', 'Historical audit comparisons'],
  },
  {
    icon: AnalyticsIcon,
    title: 'Analytics & reporting',
    description: 'Bring performance data together into dashboards built for the whole team, not just the analysts.',
    points: ['Custom date ranges & comparisons', 'Traffic source & device breakdowns', 'Shareable reports'],
  },
  {
    icon: CrmIcon,
    title: 'CRM & customer management',
    description: 'Manage contacts, deals, invoicing, and renewals without switching tools.',
    points: ['Contact & customer records', 'Invoicing & payment tracking', 'Activity history per contact'],
  },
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

// IntersectionObserver-based reveal, one instance per card, so each fades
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

function FeatureCard({ group, index }: { group: (typeof featureGroups)[number]; index: number }) {
  const { ref, visible } = useRevealOnScroll<HTMLDivElement>();
  const Icon = group.icon;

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
        {group.title}
      </h3>
      <p className="relative mt-2 text-sm leading-relaxed text-ink-500">{group.description}</p>
      <ul className="relative mt-4 flex flex-col gap-2">
        {group.points.map((point) => (
          <li key={point} className="flex items-start gap-2 text-sm text-ink-600">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500 transition-all duration-300 group-hover:w-3" />
            {point}
          </li>
        ))}
      </ul>

      <span className="relative mt-5 flex translate-x-2 items-center gap-1.5 text-sm font-semibold text-brand-600 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
        Learn more
        <ArrowRightIcon className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}

export default function Features() {
  const cta = useRevealOnScroll<HTMLElement>();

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
            Every tool your operations team needs, in one place
          </h1>
          <p className="animate-fade-up max-w-xl text-lg text-ink-300" style={{ animationDelay: '160ms' }}>
            From audits to AI, Virelo is built as a single platform rather than a bundle of disconnected apps.
          </p>
        </Container>
      </section>

      <section className="py-24">
        <Container className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featureGroups.map((group, index) => (
            <FeatureCard key={group.title} group={group} index={index} />
          ))}
        </Container>
      </section>

      <section ref={cta.ref} className="bg-ink-50 py-24">
        <Container
          className={`grid items-center gap-16 transition-all duration-700 lg:grid-cols-2 ${
            cta.visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
          }`}
        >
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
      </section>
    </>
  );
}
