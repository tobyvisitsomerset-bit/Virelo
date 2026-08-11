import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type RedTeamReviewSummary } from '../../lib/api.ts';
import { renderMarkdown } from '../../lib/markdown.ts';
import { formatDate } from '../../lib/format.ts';

export default function RedTeamHistory() {
  const [reviews, setReviews] = useState<RedTeamReviewSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailCache, setDetailCache] = useState<Record<string, string>>({});
  const [detailLoading, setDetailLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await api.redTeamHistory();
    setReviews(result.reviews);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleExpand(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (!detailCache[id]) {
      setDetailLoading(id);
      const { review } = await api.redTeamReview(id);
      setDetailCache((prev) => ({ ...prev, [id]: review.review }));
      setDetailLoading(null);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this review?')) return;
    await api.deleteRedTeamReview(id);
    if (expandedId === id) setExpandedId(null);
    await load();
  }

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <Link to="/tenant/redteam" className="text-xs font-medium text-brand-600 hover:text-brand-700">
        ← New review
      </Link>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900">RED TEAM — Review history</h1>

      {reviews.length === 0 ? (
        <p className="mt-6 text-sm text-ink-400">No reviews yet.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {reviews.map((review) => (
            <div key={review.id} className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
              <button type="button" onClick={() => toggleExpand(review.id)} className="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-ink-50">
                <div className="min-w-0">
                  <p className="truncate text-sm text-ink-900">{review.content.slice(0, 120)}{review.content.length > 120 ? '…' : ''}</p>
                  <p className="mt-1 text-xs text-ink-400">
                    {review.mode ? `/${review.mode}` : 'General'} · Level {review.level} · {formatDate(review.createdAt)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-brand-600">{expandedId === review.id ? 'Hide' : 'View'}</span>
              </button>
              {expandedId === review.id && (
                <div className="border-t border-ink-100 px-6 py-4">
                  {detailLoading === review.id ? (
                    <p className="text-sm text-ink-400">Loading…</p>
                  ) : (
                    <div className="max-h-[60vh] overflow-y-auto text-sm leading-relaxed text-ink-700" dangerouslySetInnerHTML={{ __html: renderMarkdown(detailCache[review.id] ?? '') }} />
                  )}
                  <button type="button" onClick={() => handleDelete(review.id)} className="mt-4 text-xs font-medium text-red-600 hover:text-red-700">
                    Delete review
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
