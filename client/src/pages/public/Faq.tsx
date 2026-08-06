import { Container } from '../../components/Container.tsx';
import { Button } from '../../components/Button.tsx';
import { FaqAccordion } from '../../components/FaqAccordion.tsx';
import { faqEntries } from '../../content/marketing.ts';

export default function Faq() {
  return (
    <>
      <section className="bg-ink-900 py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <span className="rounded-full border border-ink-700 bg-ink-800 px-4 py-1.5 text-xs font-medium text-ink-200">
            FAQ
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-5xl">Frequently asked questions</h1>
          <p className="max-w-xl text-lg text-ink-300">
            Everything you need to know about requesting access, onboarding, and how Virelo keeps your data isolated.
          </p>
        </Container>
      </section>

      <section className="py-24">
        <Container className="mx-auto max-w-3xl">
          <FaqAccordion items={faqEntries} />
        </Container>
      </section>

      <section className="bg-ink-50 py-24">
        <Container className="flex flex-col items-center gap-6 text-center">
          <h2 className="max-w-xl text-2xl font-bold tracking-tight text-ink-900">Still have questions?</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button to="/contact" variant="ghost" size="md">
              Contact us
            </Button>
            <Button to="/request-access" size="md">
              Request access
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
