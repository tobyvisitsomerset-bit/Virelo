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

export default function Features() {
  return (
    <>
      <section className="bg-ink-900 py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <span className="rounded-full border border-ink-700 bg-ink-800 px-4 py-1.5 text-xs font-medium text-ink-200">
            Platform features
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Every tool your operations team needs, in one place
          </h1>
          <p className="max-w-xl text-lg text-ink-300">
            From audits to AI, Virelo is built as a single platform rather than a bundle of disconnected apps.
          </p>
        </Container>
      </section>

      <section className="py-24">
        <Container className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featureGroups.map((group) => {
            const Icon = group.icon;
            return (
              <div key={group.title} className="flex flex-col rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-ink-900">{group.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{group.description}</p>
                <ul className="mt-4 flex flex-col gap-2">
                  {group.points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-ink-600">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </Container>
      </section>

      <section className="bg-ink-50 py-24">
        <Container className="grid items-center gap-16 lg:grid-cols-2">
          <ScreenshotPlaceholder label="Platform admin dashboard" />
          <div className="flex flex-col gap-6">
            <SectionHeading align="left" eyebrow="Built for platform owners" title="Oversee, provision, and support every organisation from one dashboard" />
            <p className="text-ink-500">
              Businesses sign themselves up and start working immediately — no approval queue to manage. See every
              tenant, invite administrators, and step into Support Mode when a business needs help — all logged, all
              auditable.
            </p>
            <Button to="/signup" size="md" className="w-fit">
              Sign up
              <ArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
