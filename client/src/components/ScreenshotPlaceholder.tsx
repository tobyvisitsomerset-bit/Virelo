// Stylized "browser chrome + abstract dashboard" placeholder standing in for
// a real product screenshot until one is supplied.
export function ScreenshotPlaceholder({ label = 'Product screenshot' }: { label?: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-2xl shadow-ink-900/10">
      <div className="flex items-center gap-1.5 border-b border-ink-100 bg-ink-50 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
        <span className="ml-3 rounded-full bg-white px-3 py-1 text-[11px] text-ink-400">app.virelo.io</span>
      </div>
      <div className="grid grid-cols-[180px_1fr] gap-0">
        <div className="hidden flex-col gap-2 border-r border-ink-100 bg-ink-50/60 p-4 sm:flex">
          {['Overview', 'Users', 'Integrations', 'Activity', 'Billing'].map((item, i) => (
            <div key={item} className={`h-8 rounded-md ${i === 0 ? 'bg-brand-100' : 'bg-white'} flex items-center px-3 text-[11px] font-medium text-ink-500`}>
              {item}
            </div>
          ))}
        </div>
        <div className="col-span-2 flex flex-col gap-4 p-6 sm:col-span-1">
          <div className="flex gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex-1 rounded-xl border border-ink-100 bg-white p-4">
                <div className="h-2 w-12 rounded-full bg-ink-100" />
                <div className="mt-3 h-5 w-16 rounded bg-ink-900/90" />
              </div>
            ))}
          </div>
          <div className="flex-1 rounded-xl border border-ink-100 bg-white p-4">
            <div className="h-2 w-24 rounded-full bg-ink-100" />
            <div className="mt-4 flex h-32 items-end gap-2">
              {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-brand-200" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
