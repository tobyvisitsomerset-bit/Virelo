import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type IntegrationStatus, type Tenant } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { groupByCategory } from '../../lib/integrationCategories.ts';
import { MOCK_INTEGRATION_DATA } from '../../content/mockIntegrationData.ts';
import { useAuth } from '../../lib/auth.tsx';

export default function Overview() {
  const { user } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [userCount, setUserCount] = useState(0);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.tenantOverview(), api.tenantIntegrations()])
      .then(([overview, integrationsResult]) => {
        setTenant(overview.tenant);
        setUserCount(overview.userCount);
        setIntegrations(integrationsResult.integrations);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-ink-400">Loading…</div>;
  }

  const connected = integrations.filter((integration) => integration.status === 'connected');
  const connectedByCategory = groupByCategory(connected);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Overview</h1>
      <p className="mt-1 text-sm text-ink-500">Welcome back, {user?.name}.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Business</p>
          <p className="mt-2 text-lg font-semibold text-ink-900">{tenant?.name}</p>
          {tenant && (
            <div className="mt-3">
              <StatusBadge status={tenant.status} />
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Team members</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">{userCount}</p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Industry</p>
          <p className="mt-2 text-lg font-semibold text-ink-900">{tenant?.industry || '—'}</p>
        </div>
      </div>

      {/* Dynamic — a category only appears once at least one of its
          integrations is connected, so nobody sees empty sections for
          platforms they haven't set up. */}
      {connectedByCategory.length > 0 && (
        <div className="mt-8 flex flex-col gap-8">
          {connectedByCategory.map(([category, items]) => (
            <div key={category}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">{category}</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((integration) => (
                  <Link
                    key={integration.provider}
                    to={`/tenant/integrations/${integration.provider}`}
                    className="block rounded-2xl border border-ink-100 bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
                  >
                    <div className="flex items-center gap-3">
                      <BrandIcon name={integration.name} slug={integration.iconSlug} />
                      <div>
                        <p className="text-sm font-semibold text-ink-900">{integration.name}</p>
                        {integration.accountLabel && <p className="text-xs text-ink-400">{integration.accountLabel}</p>}
                      </div>
                    </div>
                    {MOCK_INTEGRATION_DATA[integration.provider] && (
                      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ink-100 pt-4">
                        {MOCK_INTEGRATION_DATA[integration.provider].map((stat) => (
                          <div key={stat.label}>
                            <p className="text-sm font-bold text-ink-900">{stat.value}</p>
                            <p className="text-[10px] text-ink-500">{stat.label}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="mt-3 text-xs font-medium text-brand-600">View details →</p>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 rounded-2xl border border-dashed border-ink-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-ink-700">
          {connected.length > 0 ? 'More modules are on the way' : 'Connect your first service to see it here'}
        </p>
        <p className="mt-1 text-sm text-ink-400">
          {connected.length > 0
            ? 'Full analytics, CRM, and reporting modules will appear here as they become available.'
            : 'Once you connect an integration, its category will show up right here on Overview.'}
        </p>
        <Link to="/tenant/integrations" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:text-brand-700">
          Go to Integrations →
        </Link>
      </div>
    </div>
  );
}
