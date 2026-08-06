import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.tsx';
import { SupportModeBanner } from '../components/SupportModeBanner.tsx';
import { useAuth } from '../lib/auth.tsx';

const navSections: { label: string; to: string; adminOnly?: boolean }[] = [
  { label: 'Overview', to: '/tenant' },
  { label: 'Onboarding', to: '/tenant/onboarding' },
  { label: 'Users', to: '/tenant/users' },
  { label: 'Integrations', to: '/tenant/integrations' },
  { label: 'Modules', to: '/tenant/modules' },
  { label: 'Activity logs', to: '/tenant/activity-logs' },
  { label: 'Support history', to: '/tenant/support-history' },
  { label: 'Billing', to: '/tenant/billing' },
  { label: 'Business settings', to: '/tenant/settings', adminOnly: true },
];

export function TenantLayout() {
  const { user, supportSession, logout } = useAuth();
  const navigate = useNavigate();

  // A platform_owner only ever reaches this layout while in an active
  // Support Mode session (see App.tsx's RouteGuard) — treat them as
  // admin-equivalent for this tenant's nav, matching what the API allows.
  const isAdminEquivalent = user?.role === 'tenant_admin' || (user?.role === 'platform_owner' && !!supportSession);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink-50">
      <SupportModeBanner />
      <div className="flex flex-1">
        <aside className="flex w-64 shrink-0 flex-col border-r border-ink-100 bg-ink-900">
          <div className="flex h-16 items-center px-6">
            <Logo variant="light" />
          </div>
          <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-500">Your business</p>
            {navSections
              .filter((item) => !item.adminOnly || isAdminEquivalent)
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/tenant'}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive ? 'bg-brand-500 text-white' : 'text-ink-300 hover:bg-ink-800 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
          </nav>
          <div className="border-t border-ink-800 p-4">
            <p className="truncate text-xs text-ink-400">{user?.email}</p>
            <p className="text-[11px] capitalize text-ink-500">{user?.role.replace('_', ' ')}</p>
            {!supportSession && (
              <button type="button" onClick={handleLogout} className="mt-2 text-xs font-medium text-ink-300 hover:text-white">
                Log out
              </button>
            )}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
