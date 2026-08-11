const styles: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  active: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
  suspended: 'bg-red-50 text-red-700',
  pending_setup: 'bg-amber-50 text-amber-700',
  invited: 'bg-ink-100 text-ink-600',
  // CRM
  expired: 'bg-red-50 text-red-700',
  cancelled: 'bg-ink-100 text-ink-500',
  draft: 'bg-ink-100 text-ink-600',
  sent: 'bg-amber-50 text-amber-700',
  paid: 'bg-emerald-50 text-emerald-700',
  overdue: 'bg-red-50 text-red-700',
  to_do: 'bg-ink-100 text-ink-600',
  in_progress: 'bg-amber-50 text-amber-700',
  done: 'bg-emerald-50 text-emerald-700',
  // Audits
  running: 'bg-amber-50 text-amber-700',
  completed: 'bg-emerald-50 text-emerald-700',
  failed: 'bg-red-50 text-red-700',
  open: 'bg-amber-50 text-amber-700',
  fixed: 'bg-emerald-50 text-emerald-700',
  ignored: 'bg-ink-100 text-ink-500',
};

export function StatusBadge({ status }: { status: string }) {
  const classes = styles[status] ?? 'bg-ink-100 text-ink-600';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ${classes}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
