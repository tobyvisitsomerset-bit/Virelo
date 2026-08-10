import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type CrmDashboard as CrmDashboardData, type CrmXeroResult } from '../../lib/api.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';

export default function CrmDashboard() {
  const [data, setData] = useState<CrmDashboardData | null>(null);
  const [xero, setXero] = useState<CrmXeroResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.crmDashboard(), api.crmXero()]).then(([dashboard, xeroResult]) => {
      setData(dashboard);
      setXero(xeroResult);
      setLoading(false);
    });
  }, []);

  if (loading || !data) return <div className="p-8 text-ink-400">Loading…</div>;

  const activeContacts = data.contactCounts.active ?? 0;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">CRM</h1>
          <p className="mt-1 text-sm text-ink-500">Contacts, invoicing, and renewals.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/tenant/crm/contacts" className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
            Contacts
          </Link>
          <Link to="/tenant/crm/invoices/new" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">
            New invoice
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active contacts" value={String(activeContacts)} to="/tenant/crm/contacts" />
        <StatCard label="Renewals due (30 days)" value={String(data.pendingRenewalsCount)} to="/tenant/crm/renewals" tone={data.pendingRenewalsCount > 0 ? 'amber' : undefined} />
        <StatCard label="Overdue tasks" value={String(data.overdueTasksCount)} to="/tenant/crm/tasks" tone={data.overdueTasksCount > 0 ? 'red' : undefined} />
        <StatCard
          label="Outstanding invoices"
          value={`${data.invoices.outstandingCount} · ${formatMoney(data.invoices.totalOutstandingCents)}`}
          to="/tenant/crm/invoices"
          tone={data.invoices.overdueCount > 0 ? 'red' : undefined}
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Upcoming renewals</p>
            <Link to="/tenant/crm/renewals" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              View all →
            </Link>
          </div>
          {data.upcomingRenewals.length === 0 ? (
            <p className="px-6 py-6 text-sm text-ink-400">Nothing due soon.</p>
          ) : (
            <div className="divide-y divide-ink-100">
              {data.upcomingRenewals.map((contact) => (
                <Link key={contact.id} to={`/tenant/crm/contacts/${contact.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-ink-50">
                  <span className="text-sm text-ink-900">{contact.businessName}</span>
                  <span className="text-xs text-ink-500">{formatDate(contact.renewalDate)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
            <p className="text-sm font-semibold text-ink-900">Upcoming tasks</p>
            <Link to="/tenant/crm/tasks" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              View all →
            </Link>
          </div>
          {data.upcomingTasks.length === 0 ? (
            <p className="px-6 py-6 text-sm text-ink-400">Nothing due soon.</p>
          ) : (
            <div className="divide-y divide-ink-100">
              {data.upcomingTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm text-ink-900">{task.title}</p>
                    {task.contactName && <p className="text-xs text-ink-400">{task.contactName}</p>}
                  </div>
                  <span className="text-xs text-ink-500">{formatDate(task.dueDate)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-ink-900">Xero</p>
          <Link to="/tenant/crm/xero" className="text-xs font-medium text-brand-600 hover:text-brand-700">
            Full dashboard →
          </Link>
        </div>
        {!xero || !xero.connected ? (
          <p className="mt-2 text-sm text-ink-400">
            Not connected —{' '}
            <Link to="/tenant/integrations" className="text-brand-600 hover:text-brand-700">
              connect Xero
            </Link>{' '}
            to see outstanding invoices here.
          </p>
        ) : 'error' in xero ? (
          <p className="mt-2 text-sm text-red-600">{xero.error}</p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-4">
            <div>
              <p className="text-lg font-bold text-ink-900">{xero.count}</p>
              <p className="text-[11px] text-ink-500">Outstanding invoices</p>
            </div>
            <div>
              <p className="text-lg font-bold text-ink-900">{formatMoney(xero.totalOutstandingCents)}</p>
              <p className="text-[11px] text-ink-500">Total outstanding</p>
            </div>
            <div>
              <p className={`text-lg font-bold ${xero.overdueCount > 0 ? 'text-red-600' : 'text-ink-900'}`}>{xero.overdueCount}</p>
              <p className="text-[11px] text-ink-500">Overdue</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3 text-xs">
        {Object.entries(data.contactCounts).map(([status, count]) => (
          <div key={status} className="flex items-center gap-2 rounded-full border border-ink-100 bg-white px-3 py-1.5">
            <StatusBadge status={status} />
            <span className="font-medium text-ink-700">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ label, value, to, tone }: { label: string; value: string; to: string; tone?: 'amber' | 'red' }) {
  const toneClass = tone === 'red' ? 'text-red-600' : tone === 'amber' ? 'text-amber-600' : 'text-ink-900';
  return (
    <Link to={to} className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card hover:border-ink-200">
      <p className={`text-2xl font-bold ${toneClass}`}>{value}</p>
      <p className="mt-1 text-xs text-ink-500">{label}</p>
    </Link>
  );
}
