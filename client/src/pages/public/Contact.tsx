import { Container } from '../../components/Container.tsx';
import { Button } from '../../components/Button.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';

const contactChannels = [
  { title: 'General enquiries', detail: 'hello@virelo.io', href: 'mailto:hello@virelo.io' },
  { title: 'Sales & Enterprise', detail: 'sales@virelo.io', href: 'mailto:sales@virelo.io' },
  { title: 'Support (existing customers)', detail: 'support@virelo.io', href: 'mailto:support@virelo.io' },
];

export default function Contact() {
  return (
    <>
      <section className="bg-ink-900 py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <span className="rounded-full border border-ink-700 bg-ink-800 px-4 py-1.5 text-xs font-medium text-ink-200">
            Contact
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">Talk to the Virelo team</h1>
          <p className="max-w-xl text-lg text-ink-300">
            Not ready to apply for access yet? Reach out with any questions first — we&rsquo;re happy to help you figure
            out if Virelo is the right fit.
          </p>
        </Container>
      </section>

      <section className="py-24">
        <Container className="grid gap-6 sm:grid-cols-3">
          {contactChannels.map((channel) => (
            <a
              key={channel.title}
              href={channel.href}
              className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card transition-shadow hover:shadow-lg"
            >
              <h3 className="text-base font-semibold text-ink-900">{channel.title}</h3>
              <p className="mt-2 text-sm font-medium text-brand-600">{channel.detail}</p>
            </a>
          ))}
        </Container>
      </section>

      <section className="bg-ink-50 py-24">
        <Container className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
          <SectionHeading eyebrow="Ready to move forward?" title="Start with a Request Access submission" subtitle="Tell us about your business and our team will review your request directly." />
          <Button to="/request-access" size="lg">
            Request access
          </Button>
        </Container>
      </section>
    </>
  );
}
