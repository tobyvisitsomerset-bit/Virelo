import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.tsx';
import { BrandIcon } from '../components/BrandIcon.tsx';
import { SupportModeBanner } from '../components/SupportModeBanner.tsx';
import {
  HomeIcon,
  TaskIcon,
  UsersIcon,
  PlugIcon,
  GridIcon,
  ActivityIcon,
  LifeBuoyIcon,
  CreditCardIcon,
  GearIcon,
  ChevronRightIcon,
  AnalyticsIcon,
  MegaphoneIcon,
  MailIcon,
  CrmIcon,
  AuditIcon,
  ClockIcon,
  ShieldIcon,
} from '../components/icons.tsx';
import { useAuth } from '../lib/auth.tsx';
import { api, type IntegrationStatus } from '../lib/api.ts';
import { groupByCategory, categorySlug } from '../lib/integrationCategories.ts';
import { ModulesProvider, useModuleEnabled } from '../lib/modules.tsx';

type NavItem = { to: string; label: string; icon: ReactNode; end?: boolean };
// `to` is optional — most group headers (Dashboard/Manage/Activity) are
// just a toggle, but a Toolkit category header is itself a real page (the
// combined category view), so it doubles as a link.
type NavGroup = { key: string; label: string; to?: string; icon?: ReactNode; items: NavItem[] };

// One icon per Toolkit category — category is a string from the server
// catalog, so this is a lookup with a safe fallback, not a strict union.
const CATEGORY_ICONS: Record<string, ReactNode> = {
  'Website & Analytics': <AnalyticsIcon />,
  'Social Media': <MegaphoneIcon />,
  'Email Marketing': <MailIcon />,
  'CRM & Leads': <CrmIcon />,
  'E-commerce': <GridIcon />,
  'Payments & Revenue': <CreditCardIcon />,
  Finance: <AuditIcon />,
  Productivity: <TaskIcon />,
  Bookings: <ClockIcon />,
};

export function TenantLayout() {
  return (
    <ModulesProvider>
      <TenantLayoutInner />
    </ModulesProvider>
  );
}

function TenantLayoutInner() {
  const { user, supportSession, logout } = useAuth();
  const navigate = useNavigate();
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ dashboard: true, toolkit: true, manage: true, activity: true });
  const crmEnabled = useModuleEnabled('crm');
  const auditsEnabled = useModuleEnabled('website_audits');
  const reportingEnabled = useModuleEnabled('reporting');
  const redTeamEnabled = useModuleEnabled('red_team');

  // A platform_owner only ever reaches this layout while in an active
  // Support Mode session (see App.tsx's RouteGuard) — treat them as
  // admin-equivalent for this tenant's nav, matching what the API allows.
  const isAdminEquivalent = user?.role === 'tenant_admin' || (user?.role === 'platform_owner' && !!supportSession);

  useEffect(() => {
    api.tenantIntegrations().then((result) => setIntegrations(result.integrations));
  }, []);

  function toggleGroup(key: string) {
    setExpanded((e) => ({ ...e, [key]: !e[key] }));
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  // One collapsible group per category — but only once it has at least one
  // connected integration, so nobody sees an empty "Social Media" group for
  // platforms they haven't set up (Toolkit's own sidebar pattern). The
  // group header links to that category's combined toolkit page
  // (pages/tenant/ToolkitCategory.tsx); each connected app underneath
  // links to its own integration detail page — a real tab with real apps
  // nested inside it, not a flat list of category names.
  const connectedByCategory = groupByCategory(integrations.filter((i) => i.status === 'connected'));

  const groups: NavGroup[] = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      items: [{ to: '/tenant', label: 'Overview', icon: <HomeIcon />, end: true }],
    },
    ...connectedByCategory.map(([category, items]) => ({
      key: `toolkit:${category}`,
      label: category,
      to: `/tenant/toolkit/${categorySlug(category)}`,
      icon: CATEGORY_ICONS[category] ?? <GridIcon />,
      items: items.map((integration) => ({
        to: `/tenant/integrations/${integration.provider}`,
        label: integration.name,
        icon: <BrandIcon name={integration.name} slug={integration.iconSlug} size="sm" />,
      })),
    })),
    {
      key: 'manage',
      label: 'Manage',
      items: [
        ...(crmEnabled ? [{ to: '/tenant/crm', label: 'CRM', icon: <CrmIcon /> }] : []),
        ...(auditsEnabled ? [{ to: '/tenant/audits', label: 'Website Audits', icon: <AuditIcon /> }] : []),
        ...(reportingEnabled ? [{ to: '/tenant/reporting', label: 'Reporting', icon: <AnalyticsIcon /> }] : []),
        ...(redTeamEnabled ? [{ to: '/tenant/redteam', label: 'RED TEAM', icon: <ShieldIcon /> }] : []),
        { to: '/tenant/integrations', label: 'Integrations', icon: <PlugIcon /> },
        { to: '/tenant/modules', label: 'App Store', icon: <GridIcon /> },
        { to: '/tenant/users', label: 'Users', icon: <UsersIcon /> },
        { to: '/tenant/billing', label: 'Billing', icon: <CreditCardIcon /> },
        ...(isAdminEquivalent ? [{ to: '/tenant/settings', label: 'Settings', icon: <GearIcon /> }] : []),
        { to: '/tenant/onboarding', label: 'Onboarding', icon: <TaskIcon /> },
      ],
    },
    {
      key: 'activity',
      label: 'Activity',
      items: [
        { to: '/tenant/activity-logs', label: 'Activity logs', icon: <ActivityIcon /> },
        { to: '/tenant/support-history', label: 'Support history', icon: <LifeBuoyIcon /> },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-ink-50">
      <SupportModeBanner />
      <div className="flex flex-1">
        <aside className="flex w-64 shrink-0 flex-col border-r border-ink-100 bg-ink-900">
          <div className="flex h-16 items-center px-6">
            <Logo variant="light" />
          </div>
          <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
            {groups.map((group) => (
              <div key={group.key}>
                <div className="flex w-full items-center gap-1 rounded-lg pr-1.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                  {group.to ? (
                    <NavLink
                      to={group.to}
                      className={({ isActive }) =>
                        `flex flex-1 items-center gap-2 truncate rounded-lg px-3 py-1.5 hover:bg-ink-800 hover:text-white ${
                          isActive ? 'text-brand-400' : 'text-white/80'
                        }`
                      }
                    >
                      {group.icon && <span className="shrink-0 normal-case">{group.icon}</span>}
                      <span className="truncate">{group.label}</span>
                    </NavLink>
                  ) : (
                    <span className="flex-1 truncate px-3 py-1.5 text-white/80">{group.label}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    aria-label={expanded[group.key] !== false ? 'Collapse' : 'Expand'}
                    className="shrink-0 rounded p-1 hover:bg-ink-800"
                  >
                    <ChevronRightIcon className={`transition-transform ${expanded[group.key] !== false ? 'rotate-90' : ''}`} />
                  </button>
                </div>
                {expanded[group.key] !== false && (
                  <div className="mt-1 space-y-1">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white transition-colors ${
                            isActive ? 'bg-brand-500' : 'hover:bg-ink-800'
                          }`
                        }
                      >
                        <span className="shrink-0">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="border-t border-ink-800 p-4">
            <p className="truncate text-xs text-white">{user?.email}</p>
            <p className="text-[11px] capitalize text-white/70">{user?.role.replace('_', ' ')}</p>
            {!supportSession && (
              <button type="button" onClick={handleLogout} className="mt-2 text-xs font-medium text-white hover:text-white/70">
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
