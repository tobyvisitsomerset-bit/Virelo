import { Fragment, useEffect, useState } from 'react';
import { api, type ActivityLogEntry, type SupportSessionListItem } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

export default function SupportSessions() {
  const [sessions, setSessions] = useState<SupportSessionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activity, setActivity] = useState<ActivityLogEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  useEffect(() => {
    api
      .listSupportSessions()
      .then((result) => setSessions(result.sessions))
      .finally(() => setLoading(false));
  }, []);

  async function toggleExpand(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    setActivityLoading(true);
    try {
      const result = await api.platformSupportSessionActivity(id);
      setActivity(result.activity);
    } finally {
      setActivityLoading(false);
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Support sessions</h1>
      <p className="mt-1 text-sm text-ink-500">Every time a Platform Owner has entered Support Mode on a tenant.</p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-ink-500">
              <th className="px-5 py-3 font-medium">Tenant</th>
              <th className="px-5 py-3 font-medium">Platform owner</th>
              <th className="px-5 py-3 font-medium">Reason</th>
              <th className="px-5 py-3 font-medium">Started</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-ink-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && sessions.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-ink-400">
                  No support sessions yet.
                </td>
              </tr>
            )}
            {sessions.map((s) => (
              <Fragment key={s.id}>
                <tr>
                  <td className="px-5 py-4 font-medium text-ink-900">{s.tenantName}</td>
                  <td className="px-5 py-4 text-ink-600">{s.platformOwnerName}</td>
                  <td className="px-5 py-4 text-ink-600">{s.reason}</td>
                  <td className="px-5 py-4 text-ink-500">{new Date(s.startedAt).toLocaleString()}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-5 py-4">
                    <Button size="md" variant="ghost" onClick={() => toggleExpand(s.id)} className="!px-3 !py-1.5 !text-xs">
                      {expandedId === s.id ? 'Hide actions' : 'View actions'}
                    </Button>
                  </td>
                </tr>
                {expandedId === s.id && (
                  <tr>
                    <td colSpan={6} className="bg-ink-50 px-5 py-4">
                      {activityLoading && <p className="text-sm text-ink-400">Loading actions…</p>}
                      {!activityLoading && activity.length === 0 && <p className="text-sm text-ink-400">No actions recorded during this session.</p>}
                      {!activityLoading && activity.length > 0 && (
                        <ul className="flex flex-col gap-1.5">
                          {activity.map((a) => (
                            <li key={a.id} className="flex items-center justify-between text-xs">
                              <span className="font-mono text-ink-700">{a.action}</span>
                              <span className="text-ink-400">{new Date(a.createdAt).toLocaleString()}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
