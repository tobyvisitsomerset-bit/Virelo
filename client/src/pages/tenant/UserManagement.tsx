import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type AuthUser, type UserRole } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';
import { useAuth } from '../../lib/auth.tsx';

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('tenant_user');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await api.tenantUsers();
    setUsers(result.users);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await api.inviteTenantUser({ name, email, role });
      setSuccess(`Invitation sent to ${email}.`);
      setName('');
      setEmail('');
      setRole('tenant_user');
      setShowInvite(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invitation');
    } finally {
      setSubmitting(false);
    }
  }

  const canInvite = currentUser?.role === 'tenant_admin';

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Users</h1>
          <p className="mt-1 text-sm text-ink-500">Everyone with access to your organisation on Virelo.</p>
        </div>
        {canInvite && (
          <Button size="md" onClick={() => setShowInvite((v) => !v)}>
            {showInvite ? 'Cancel' : 'Invite user'}
          </Button>
        )}
      </div>

      {success && <p className="mt-4 text-sm text-emerald-600">{success}</p>}

      {showInvite && (
        <form onSubmit={handleInvite} className="mt-6 flex flex-col gap-4 rounded-2xl border border-ink-100 bg-white p-6 shadow-card sm:flex-row sm:items-end sm:gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-ink-700">Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-ink-700">Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-700">Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="mt-1.5 rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500">
              <option value="tenant_user">Tenant User</option>
              <option value="tenant_admin">Tenant Admin</option>
            </select>
          </div>
          <Button type="submit" size="md" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send invite'}
          </Button>
        </form>
      )}

      {error && <p className="mt-4 text-sm text-brand-600">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-ink-500">
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-ink-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading &&
              users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-4 font-medium text-ink-900">{u.name}</td>
                  <td className="px-5 py-4 text-ink-600">{u.email}</td>
                  <td className="px-5 py-4 capitalize text-ink-600">{u.role.replace('_', ' ')}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={u.status} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
