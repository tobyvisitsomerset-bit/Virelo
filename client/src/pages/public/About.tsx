import { Container } from '../../components/Container.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/Button.tsx';
import { ShieldIcon, PuzzleIcon, TaskIcon } from '../../components/icons.tsx';

const values = [
  {
    icon: ShieldIcon,
    title: 'Trust by design',
    body: 'Every business gets its own isolated tenant, and every action — including platform support access — is logged and auditable.',
  },
  {
    icon: PuzzleIcon,
    title: 'Modular, not monolithic',
    body: 'Every organisation enables the modules it needs, without paying for or navigating the ones it doesn’t.',
  },
  {
    icon: TaskIcon,
    title: 'Built for real teams',
    body: 'Role-based access means admins and everyday users each get an experience suited to what they actually do.',
  },
];

export default function About() {
  return (
    <>
      <section className="bg-ink-900 py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <span className="rounded-full border border-ink-700 bg-ink-800 px-4 py-1.5 text-xs font-medium text-ink-200">
            About Virelo
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
            One platform for the tools growing businesses actually run on
          </h1>
          <p className="max-w-xl text-lg text-ink-300">
            Virelo started from a simple observation: businesses were stitching together audits, analytics, CRM, and
            task tools by hand. We built the platform that connects them instead.
          </p>
        </Container>
      </section>

      <section className="py-24">
        <Container className="mx-auto flex max-w-3xl flex-col gap-6 text-center">
          <SectionHeading title="Our approach" />
          <p className="text-ink-500">
            Rather than another all-in-one suite bolted together after the fact, Virelo is built as a genuine
            multi-tenant platform from day one — with the security, isolation, and support model that businesses of
            any size can rely on as they scale from a handful of users to thousands.
          </p>
        </Container>
      </section>

      <section className="bg-ink-50 py-24">
        <Container className="grid gap-6 sm:grid-cols-3">
          {values.map((value) => {
            const Icon = value.icon;
            return (
              <div key={value.title} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-ink-900">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{value.body}</p>
              </div>
            );
          })}
        </Container>
      </section>

      <section className="py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <h2 className="max-w-xl text-3xl font-bold tracking-tight text-ink-900">Want to see if Virelo is a fit for your business?</h2>
          <Button to="/signup" size="lg">
            Sign up
          </Button>
        </Container>
      </section>
    </>
  );
}
