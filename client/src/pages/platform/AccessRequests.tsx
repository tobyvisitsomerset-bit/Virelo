import { useCallback, useEffect, useState } from 'react';
import { api, type AccessRequest, type RequestStatus } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

const tabs: { label: string; value: RequestStatus }[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
];

export default function AccessRequests() {
  const [status, setStatus] = useState<RequestStatus>('pending');
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (nextStatus: RequestStatus) => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listAccessRequests(nextStatus);
      setRequests(result.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(status);
  }, [status, load]);

  async function handleApprove(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await api.approveAccessRequest(id);
      await load(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve request');
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await api.rejectAccessRequest(id, rejectReason || undefined);
      setRejectingId(null);
      setRejectReason('');
      await load(status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject request');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Access requests</h1>
          <p className="mt-1 text-sm text-ink-500">Review businesses requesting access to Virelo.</p>
        </div>
      </div>

      <div className="mt-6 flex gap-1 border-b border-ink-100">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatus(tab.value)}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium ${
              status === tab.value ? 'border-brand-500 text-brand-600' : 'border-transparent text-ink-500 hover:text-ink-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-brand-600">{error}</p>}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-ink-500">
              <th className="px-5 py-3 font-medium">Company</th>
              <th className="px-5 py-3 font-medium">Contact</th>
              <th className="px-5 py-3 font-medium">Industry</th>
              <th className="px-5 py-3 font-medium">Employees</th>
              <th className="px-5 py-3 font-medium">Submitted</th>
              <th className="px-5 py-3 font-medium">Status</th>
              {status === 'pending' && <th className="px-5 py-3 font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-ink-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && requests.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-ink-400">
                  No {status} requests.
                </td>
              </tr>
            )}
            {requests.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="px-5 py-4">
                  <p className="font-medium text-ink-900">{r.companyName}</p>
                  {r.website && <p className="text-xs text-ink-400">{r.website}</p>}
                </td>
                <td className="px-5 py-4">
                  <p className="text-ink-700">{r.contactName}</p>
                  <p className="text-xs text-ink-400">{r.email}</p>
                </td>
                <td className="px-5 py-4 text-ink-600">{r.industry || '—'}</td>
                <td className="px-5 py-4 text-ink-600">{r.employeeCount || '—'}</td>
                <td className="px-5 py-4 text-ink-500">{new Date(r.createdAt).toLocaleDateString()}</td>
                <td className="px-5 py-4">
                  <StatusBadge status={r.status} />
                </td>
                {status === 'pending' && (
                  <td className="px-5 py-4">
                    {rejectingId === r.id ? (
                      <div className="flex flex-col gap-2">
                        <input
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Reason (optional)"
                          className="w-48 rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <Button size="md" variant="secondary" disabled={busyId === r.id} onClick={() => handleReject(r.id)} className="!px-3 !py-1.5 !text-xs">
                            Confirm reject
                          </Button>
                          <Button size="md" variant="ghost" onClick={() => setRejectingId(null)} className="!px-3 !py-1.5 !text-xs">
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Button size="md" disabled={busyId === r.id} onClick={() => handleApprove(r.id)} className="!px-3 !py-1.5 !text-xs">
                          Approve
                        </Button>
                        <Button size="md" variant="ghost" disabled={busyId === r.id} onClick={() => setRejectingId(r.id)} className="!px-3 !py-1.5 !text-xs">
                          Reject
                        </Button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
