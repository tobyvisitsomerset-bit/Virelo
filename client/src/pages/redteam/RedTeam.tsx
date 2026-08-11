import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.ts';
import { renderMarkdown } from '../../lib/markdown.ts';
import { Button } from '../../components/Button.tsx';

const MODES = [
  { value: '', label: 'General' },
  { value: 'governance', label: '/governance' },
  { value: 'ai', label: '/ai' },
  { value: 'website', label: '/website' },
  { value: 'legal', label: '/legal' },
  { value: 'security', label: '/security' },
  { value: 'business', label: '/business' },
  { value: 'customer', label: '/customer' },
  { value: 'board', label: '/board' },
  { value: 'audit', label: '/audit' },
  { value: 'privacy', label: '/privacy' },
];

const LEVELS = [
  { value: 1, label: '1 — Light' },
  { value: 2, label: '2 — Moderate' },
  { value: 3, label: '3 — Strong (default)' },
  { value: 4, label: '4 — Board-level' },
  { value: 5, label: '5 — Audit & regulatory' },
];

export default function RedTeam() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [content, setContent] = useState('');
  const [mode, setMode] = useState('');
  const [level, setLevel] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState('');

  useEffect(() => {
    api
      .redTeamStatus()
      .then((s) => setEnabled(s.enabled))
      .catch(() => setEnabled(false));
  }, []);

  async function handleSubmit() {
    if (!content.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.runRedTeamReview({ content: content.trim(), mode: mode || undefined, level });
      setReview(data.review);
    } catch (err) {
      setReview('');
      setError(err instanceof Error ? err.message : 'RED TEAM review failed — try again.');
    } finally {
      setLoading(false);
    }
  }

  if (enabled === null) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">RED TEAM</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            Paste a proposal, plan, policy, or decision. RED TEAM will challenge it — assumptions, risks, blind spots, and a
            final verdict — before you commit to it.
          </p>
        </div>
        <Link to="/tenant/redteam/history" className="text-xs font-medium text-brand-600 hover:text-brand-700">
          Review history →
        </Link>
      </div>

      {!enabled ? (
        <div className="mt-6 rounded-2xl border border-ink-100 bg-white p-8 text-center shadow-card">
          <p className="text-sm text-ink-500">Claude isn't connected yet.</p>
          <p className="mt-1 text-xs text-ink-400">This tool needs an Anthropic API key configured on the server — ask your platform admin.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
          <div className="space-y-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-700">Content to review</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={12}
                placeholder="Paste a proposal, plan, policy, or decision to submit for review…"
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-700">Specialist mode</label>
                <select value={mode} onChange={(e) => setMode(e.target.value)} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
                  {MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-700">Challenge level</label>
                <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
                  {LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button size="md" className="w-full justify-center" disabled={!content.trim() || loading} onClick={handleSubmit}>
              {loading ? 'Running review…' : 'Run RED TEAM review'}
            </Button>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            {review ? (
              <div className="max-h-[75vh] overflow-y-auto text-sm leading-relaxed text-ink-700" dangerouslySetInnerHTML={{ __html: renderMarkdown(review) }} />
            ) : (
              <p className="text-sm italic text-ink-400">Submit something for review to see the RED TEAM verdict here.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
