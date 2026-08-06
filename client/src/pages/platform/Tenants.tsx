import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, type SubscriptionPlan, type Tenant } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';
import { useAuth } from '../../lib/auth.tsx';

export default function Tenants() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [assignedPlan, setAssignedPlan] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [supportingId, setSupportingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingBusy, setDeletingBusy] = useState<string | null>(null);

  function load() {
    setLoading(true);
    return Promise.all([api.listTenants(), api.listSubscriptionPlans()])
      .then(([tenantsResult, plansResult]) => {
        setTenants(tenantsResult.tenants);
        setPlans(plansResult.plans);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleEnterSupportMode(tenantId: string) {
    if (!reason.trim()) {
      setError('A reason is required to enter Support Mode.');
      return;
    }
    setEntering(true);
    setError(null);
    try {
      await api.enterSupportSession(tenantId, reason.trim());
      await refresh();
      navigate('/tenant', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enter Support Mode');
    } finally {
      setEntering(false);
    }
  }

  async function handleAssignPlan(tenantId: string) {
    const planId = assignedPlan[tenantId];
    if (!planId) return;
    setAssigningId(tenantId);
    setError(null);
    try {
      await api.assignPlan(tenantId, planId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign plan');
    } finally {
      setAssigningId(null);
    }
  }

  async function handleDelete(tenant: Tenant) {
    setDeletingBusy(tenant.id);
    setError(null);
    try {
      await api.deleteTenant(tenant.id);
      setDeletingId(null);
      setDeleteConfirmText('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete tenant');
    } finally {
      setDeletingBusy(null);
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Tenants</h1>
      <p className="mt-1 text-sm text-ink-500">Every business currently on Virelo.</p>

      {error && <p className="mt-4 text-sm text-brand-600">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full min-w-[1040px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-ink-500">
              <th className="px-5 py-3 font-medium">Business</th>
              <th className="px-5 py-3 font-medium">Slug</th>
              <th className="px-5 py-3 font-medium">Industry</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Created</th>
              <th className="px-5 py-3 font-medium">Plan</th>
              <th className="px-5 py-3 font-medium">Actions</th>
              <th className="px-5 py-3 font-medium">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-ink-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && tenants.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-ink-400">
                  No tenants yet — approve an access request to create one.
                </td>
              </tr>
            )}
            {tenants.map((t) => (
              <tr key={t.id} className="align-top">
                <td className="px-5 py-4 font-medium text-ink-900">{t.name}</td>
                <td className="px-5 py-4 text-ink-500">{t.slug}</td>
                <td className="px-5 py-4 text-ink-600">{t.industry || '—'}</td>
                <td className="px-5 py-4">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-5 py-4 text-ink-500">{new Date(t.createdAt).toLocaleDateString()}</td>
                <td className="px-5 py-4">
                  <div className="flex flex-col gap-2">
                    <select
                      value={assignedPlan[t.id] ?? ''}
                      onChange={(e) => setAssignedPlan((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      className="rounded-lg border border-ink-200 px-2 py-1.5 text-xs"
                    >
                      <option value="">Select plan…</option>
                      {plans.map((plan) => (
                        <option key={plan.id} value={plan.id}>
                          {plan.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="md"
                      variant="ghost"
                      disabled={!assignedPlan[t.id] || assigningId === t.id}
                      onClick={() => handleAssignPlan(t.id)}
                      className="!px-3 !py-1.5 !text-xs"
                    >
                      {assigningId === t.id ? 'Assigning…' : 'Assign plan'}
                    </Button>
                  </div>
                </td>
                <td className="px-5 py-4">
                  {supportingId === t.id ? (
                    <div className="flex flex-col gap-2">
                      <input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Reason for support access"
                        className="w-56 rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs"
                      />
                      <div className="flex gap-2">
                        <Button size="md" disabled={entering} onClick={() => handleEnterSupportMode(t.id)} className="!px-3 !py-1.5 !text-xs">
                          Enter Support Mode
                        </Button>
                        <Button size="md" variant="ghost" onClick={() => setSupportingId(null)} className="!px-3 !py-1.5 !text-xs">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="md"
                      variant="ghost"
                      onClick={() => {
                        setSupportingId(t.id);
                        setReason('');
                        setError(null);
                      }}
                      className="!px-3 !py-1.5 !text-xs"
                    >
                      Enter Support Mode
                    </Button>
                  )}
                </td>
                <td className="px-5 py-4">
                  {deletingId === t.id ? (
                    <div className="flex flex-col gap-2">
                      <p className="w-56 text-xs text-ink-500">
                        This permanently deletes <span className="font-medium text-ink-700">{t.name}</span> and all its
                        users, invitations, and history. Type <span className="font-mono font-medium">{t.slug}</span> to
                        confirm.
                      </p>
                      <input
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder={t.slug}
                        className="w-56 rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="md"
                          disabled={deleteConfirmText !== t.slug || deletingBusy === t.id}
                          onClick={() => handleDelete(t)}
                          className="!bg-red-600 !px-3 !py-1.5 !text-xs hover:!bg-red-700"
                        >
                          {deletingBusy === t.id ? 'Deleting…' : 'Confirm delete'}
                        </Button>
                        <Button
                          size="md"
                          variant="ghost"
                          onClick={() => {
                            setDeletingId(null);
                            setDeleteConfirmText('');
                          }}
                          className="!px-3 !py-1.5 !text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="md"
                      variant="ghost"
                      onClick={() => {
                        setDeletingId(t.id);
                        setDeleteConfirmText('');
                        setError(null);
                      }}
                      className="!px-3 !py-1.5 !text-xs !text-red-600 hover:!bg-red-50"
                    >
                      Delete
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
