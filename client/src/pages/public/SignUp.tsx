import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container } from '../../components/Container.tsx';
import { Button } from '../../components/Button.tsx';
import { Logo } from '../../components/Logo.tsx';
import { api, type SignUpInput } from '../../lib/api.ts';
import { useAuth } from '../../lib/auth.tsx';

const emptyForm: SignUpInput = {
  companyName: '',
  contactName: '',
  email: '',
  password: '',
};

const inputClass =
  'mt-1.5 w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500';

export default function SignUp() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [form, setForm] = useState<SignUpInput>(emptyForm);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof SignUpInput>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api.signUp(form);
      await refresh();
      navigate('/tenant', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-8 text-center text-2xl font-bold tracking-tight text-ink-900">Create your Virelo account</h1>
        <p className="mt-2 text-center text-sm text-ink-500">
          Set up your organisation and get started right away — full access, no approval, no card.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
          <div>
            <label htmlFor="companyName" className="block text-sm font-medium text-ink-700">
              Company name
            </label>
            <input
              id="companyName"
              required
              value={form.companyName}
              onChange={(e) => update('companyName', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="contactName" className="block text-sm font-medium text-ink-700">
              Your name
            </label>
            <input
              id="contactName"
              required
              value={form.contactName}
              onChange={(e) => update('contactName', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-ink-700">
              Work email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-ink-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-ink-700">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass}
            />
          </div>

          {error && <p className="text-sm text-brand-600">{error}</p>}

          <Button type="submit" size="md" className="mt-2 w-full" disabled={submitting}>
            {submitting ? 'Creating your account…' : 'Create account'}
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-ink-500">
          Already on Virelo?{' '}
          <a href="/login" className="font-medium text-brand-600 hover:text-brand-700">
            Log in
          </a>
        </p>
      </div>
    </Container>
  );
}
