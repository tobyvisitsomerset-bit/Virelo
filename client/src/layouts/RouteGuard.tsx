import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth.tsx';
import type { UserRole } from '../lib/api.ts';

// Client-side guard for UX only (instant redirect instead of a flash of
// the wrong screen) — the real security boundary is the API's
// requireAuth/requireRole/requireTenantScope middleware chain.
export function RouteGuard({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { user, supportSession, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-ink-400">
        Loading…
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  // A platform_owner in an active Support Mode session is allowed onto any
  // tenant-guarded route (mirrors the API's requireTenantScope, which
  // resolves their tenantId from the support session) — this is what lets
  // them use the same tenant dashboard pages a Tenant Admin would.
  const isTenantGuardedRoute = allowedRoles.includes('tenant_admin') || allowedRoles.includes('tenant_user');
  const actingAsTenantViaSupportMode = user.role === 'platform_owner' && isTenantGuardedRoute && !!supportSession;

  if (!allowedRoles.includes(user.role) && !actingAsTenantViaSupportMode) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
