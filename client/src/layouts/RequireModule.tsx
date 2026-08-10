import { Navigate, Outlet } from 'react-router-dom';
import { useModules } from '../lib/modules.tsx';

// Same "UX-only, real boundary is the API" note as RouteGuard.tsx — the
// server's requireModuleEnabled middleware is the actual gate.
export function RequireModule({ moduleKey }: { moduleKey: string }) {
  const { modules, loading } = useModules();

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center text-sm text-ink-400">Loading…</div>;
  }

  const enabled = modules.find((m) => m.key === moduleKey)?.enabled ?? false;
  if (!enabled) return <Navigate to="/tenant/modules" replace />;

  return <Outlet />;
}
