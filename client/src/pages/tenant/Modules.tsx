import { useCallback, useEffect, useState } from 'react';
import { api, type TenantModule } from '../../lib/api.ts';

export default function Modules() {
  const [modules, setModules] = useState<TenantModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await api.tenantModules();
    setModules(result.modules);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleToggle(module: TenantModule) {
    setBusy(module.id);
    try {
      await api.toggleModule(module.id, !module.enabled);
      await load();
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Modules</h1>
      <p className="mt-1 text-sm text-ink-500">
        Enable the business modules your organisation uses. Most modules are still on the way — this is the
        framework that will host them.
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {modules.map((module) => (
          <div key={module.id} className="flex items-center justify-between rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-ink-900">{module.name}</p>
                {module.catalogStatus === 'planned' && (
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-medium text-ink-500">Coming soon</span>
                )}
              </div>
              <p className="mt-1 text-sm text-ink-500">{module.description}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={module.enabled}
              disabled={busy === module.id || module.catalogStatus === 'planned'}
              onClick={() => handleToggle(module)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
                module.enabled ? 'bg-brand-500' : 'bg-ink-200'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  module.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
