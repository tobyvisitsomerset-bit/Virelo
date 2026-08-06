import { useEffect, useMemo, useState } from 'react';
import { api, type ActivityLogEntry } from '../../lib/api.ts';

const PAGE_SIZE = 50;

export default function ActivityLogs() {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api
      .listPlatformActivity(PAGE_SIZE, 0)
      .then((result) => {
        setLogs(result.logs);
        setHasMore(result.logs.length === PAGE_SIZE);
      })
      .finally(() => setLoading(false));
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const result = await api.listPlatformActivity(PAGE_SIZE, logs.length);
      setLogs((prev) => [...prev, ...result.logs]);
      setHasMore(result.logs.length === PAGE_SIZE);
    } finally {
      setLoadingMore(false);
    }
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return logs;
    return logs.filter((log) => `${log.action} ${log.actorRole} ${log.entityType ?? ''}`.toLowerCase().includes(term));
  }, [logs, search]);

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Activity logs</h1>
          <p className="mt-1 text-sm text-ink-500">Platform-wide audit trail, most recent first.</p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by action, role, or entity…"
          className="w-64 rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        />
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-ink-500">
              <th className="px-5 py-3 font-medium">When</th>
              <th className="px-5 py-3 font-medium">Actor</th>
              <th className="px-5 py-3 font-medium">Action</th>
              <th className="px-5 py-3 font-medium">Entity</th>
              <th className="px-5 py-3 font-medium">Support session</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-ink-400">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-ink-400">
                  {logs.length === 0 ? 'No activity yet.' : 'No activity matches your filter.'}
                </td>
              </tr>
            )}
            {filtered.map((log) => (
              <tr key={log.id}>
                <td className="px-5 py-4 text-ink-500">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="px-5 py-4 capitalize text-ink-600">{log.actorRole.replace('_', ' ')}</td>
                <td className="px-5 py-4 font-mono text-xs text-ink-900">{log.action}</td>
                <td className="px-5 py-4 text-ink-500">{log.entityType ? `${log.entityType}:${log.entityId?.slice(0, 8)}` : '—'}</td>
                <td className="px-5 py-4 text-ink-500">{log.supportSessionId ? log.supportSessionId.slice(0, 8) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && hasMore && !search && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50 disabled:opacity-50"
          >
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  );
}
