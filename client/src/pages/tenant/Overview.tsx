import { useEffect, useState } from 'react';
import { api, type Tenant } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { useAuth } from '../../lib/auth.tsx';

export default function Overview() {
  const { user } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .tenantOverview()
      .then((result) => {
        setTenant(result.tenant);
        setUserCount(result.userCount);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-ink-400">Loading…</div>;
  }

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

      <div className="mt-8 rounded-2xl border border-dashed border-ink-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-ink-700">More modules are on the way</p>
        <p className="mt-1 text-sm text-ink-400">Integrations, analytics, and business modules will appear here as they become available.</p>
      </div>
    </div>
  );
}
