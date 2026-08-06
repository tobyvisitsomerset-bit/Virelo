import { useState, type FormEvent, type ReactNode } from 'react';
import { Container } from '../../components/Container.tsx';
import { Button } from '../../components/Button.tsx';
import { api, type AccessRequestInput } from '../../lib/api.ts';

const employeeRanges = ['1-10', '11-50', '51-200', '201-500', '500+'];

const emptyForm: AccessRequestInput = {
  companyName: '',
  contactName: '',
  email: '',
  website: '',
  phone: '',
  industry: '',
  employeeCount: '',
  reason: '',
};

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-700">
      {label}
      {children}
    </label>
  );
}

const inputClass =
  'w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm font-normal text-ink-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500';

export default function RequestAccess() {
  const [form, setForm] = useState<AccessRequestInput>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function update<K extends keyof AccessRequestInput>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.submitAccessRequest(form);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <Container className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-16">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M5 12l5 5 9-11" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-ink-900">Request received</h1>
          <p className="mt-3 text-ink-500">
            Thanks — our team will review your request and get back to you by email. There&rsquo;s nothing else to do
            right now.
          </p>
          <Button to="/" variant="ghost" size="md" className="mt-8">
            Back to home
          </Button>
        </div>
      </Container>
    );
  }

  return (
    <section className="py-16">
      <Container className="mx-auto max-w-2xl">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">Request access to Virelo</h1>
          <p className="mt-3 text-ink-500">
            Tell us a bit about your business. There&rsquo;s no self-serve signup — every request is reviewed by our
            team before an account is created.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-5 rounded-2xl border border-ink-100 bg-white p-8 shadow-card">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Company name">
              <input required value={form.companyName} onChange={(e) => update('companyName', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Contact name">
              <input required value={form.contactName} onChange={(e) => update('contactName', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email">
              <input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => update('phone', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Website">
              <input value={form.website} onChange={(e) => update('website', e.target.value)} placeholder="https://" className={inputClass} />
            </Field>
            <Field label="Industry">
              <input value={form.industry} onChange={(e) => update('industry', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <Field label="Number of employees">
            <select value={form.employeeCount} onChange={(e) => update('employeeCount', e.target.value)} className={inputClass}>
              <option value="">Select a range</option>
              {employeeRanges.map((range) => (
                <option key={range} value={range}>
                  {range}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Why are you interested in Virelo?">
            <textarea
              value={form.reason}
              onChange={(e) => update('reason', e.target.value)}
              rows={4}
              className={inputClass}
              placeholder="Tell us about your team and what you're hoping to solve."
            />
          </Field>

          {error && <p className="text-sm text-brand-600">{error}</p>}

          <Button type="submit" size="lg" disabled={submitting} className="mt-2">
            {submitting ? 'Submitting…' : 'Submit request'}
          </Button>
        </form>
      </Container>
    </section>
  );
}
