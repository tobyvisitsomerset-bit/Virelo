import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.tsx';
import { useAuth } from '../lib/auth.tsx';

const navSections: { label: string; to: string }[] = [
  { label: 'Access requests', to: '/platform/access-requests' },
  { label: 'Tenants', to: '/platform/tenants' },
  { label: 'Support sessions', to: '/platform/support-sessions' },
  { label: 'Activity logs', to: '/platform/activity-logs' },
  { label: 'Emails', to: '/platform/emails' },
];

export function PlatformLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-ink-50">
      <aside className="flex w-64 shrink-0 flex-col border-r border-ink-100 bg-ink-900">
        <div className="flex h-16 items-center px-6">
          <Logo variant="light" />
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-500">Platform admin</p>
          {navSections.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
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
          <button type="button" onClick={handleLogout} className="mt-2 text-xs font-medium text-ink-300 hover:text-white">
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
