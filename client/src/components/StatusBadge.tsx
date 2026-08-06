const styles: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  active: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
  suspended: 'bg-red-50 text-red-700',
  pending_setup: 'bg-amber-50 text-amber-700',
  invited: 'bg-ink-100 text-ink-600',
};

export function StatusBadge({ status }: { status: string }) {
  const classes = styles[status] ?? 'bg-ink-100 text-ink-600';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ${classes}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
