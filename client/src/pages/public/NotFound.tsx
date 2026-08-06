import { Container } from '../../components/Container.tsx';
import { Button } from '../../components/Button.tsx';

export default function NotFound() {
  return (
    <Container className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">404</p>
      <h1 className="text-3xl font-bold tracking-tight text-ink-900">Page not found</h1>
      <p className="max-w-sm text-ink-500">The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.</p>
      <Button to="/" variant="ghost" size="md">
        Back to home
      </Button>
    </Container>
  );
}
