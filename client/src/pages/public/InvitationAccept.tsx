import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Container } from '../../components/Container.tsx';
import { Button } from '../../components/Button.tsx';
import { Logo } from '../../components/Logo.tsx';
import { api, type InvitationPreview } from '../../lib/api.ts';
import { useAuth } from '../../lib/auth.tsx';

export default function InvitationAccept() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { refresh } = useAuth();

  const [invitation, setInvitation] = useState<InvitationPreview | null>(null);
  const [checking, setChecking] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    api
      .verifyInvitation(token)
      .then((result) => setInvitation(result.invitation))
      .catch(() => setInvalid(true))
      .finally(() => setChecking(false));
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.acceptInvitation(token, password);
      await refresh();
      navigate(result.user.role === 'platform_owner' ? '/platform' : '/tenant', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <Container className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-16 text-ink-400">
        Checking your invitation…
      </Container>
    );
  }

  if (invalid || !invitation) {
    return (
      <Container className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 py-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">This invitation isn&rsquo;t valid</h1>
        <p className="max-w-sm text-ink-500">It may have expired or already been used. Contact your administrator for a new invitation.</p>
        <Button to="/" variant="ghost" size="md">
          Back to home
        </Button>
      </Container>
    );
  }

  return (
    <Container className="flex min-h-[calc(100vh-4rem)] items-center justify-center py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-8 text-center text-2xl font-bold tracking-tight text-ink-900">
          Activate your account for {invitation.tenantName}
        </h1>
        <p className="mt-2 text-center text-sm text-ink-500">
          Setting up as <span className="font-medium text-ink-700">{invitation.email}</span>
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-ink-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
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
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-ink-200 px-3.5 py-2.5 text-sm text-ink-900 outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {error && <p className="text-sm text-brand-600">{error}</p>}

          <Button type="submit" size="md" className="mt-2 w-full" disabled={submitting}>
            {submitting ? 'Activating…' : 'Activate account'}
          </Button>
        </form>
      </div>
    </Container>
  );
}
