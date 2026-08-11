import { useCallback, useEffect, useState } from 'react';
import { api, type TenantModule } from '../../lib/api.ts';
import { Button } from '../../components/Button.tsx';
import { AuditIcon, AnalyticsIcon, CrmIcon, AiIcon, WebsiteIcon, ShieldIcon, GridIcon } from '../../components/icons.tsx';

const MODULE_ICONS: Record<string, typeof GridIcon> = {
  audit: AuditIcon,
  analytics: AnalyticsIcon,
  crm: CrmIcon,
  ai: AiIcon,
  website: WebsiteIcon,
  shield: ShieldIcon,
};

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

  const installedCount = modules.filter((m) => m.enabled).length;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">App Store</h1>
      <p className="mt-1 text-sm text-ink-500">
        Install the apps your business needs. {installedCount > 0 && `${installedCount} installed. `}More apps are being
        added regularly.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((module) => {
          const Icon = MODULE_ICONS[module.icon ?? ''] ?? GridIcon;
          const comingSoon = module.catalogStatus === 'planned';
          return (
            <div key={module.id} className="flex flex-col rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon />
                </div>
                {comingSoon ? (
                  <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-medium text-ink-500">Coming soon</span>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">Featured</span>
                )}
              </div>
              <p className="mt-4 font-semibold text-ink-900">{module.name}</p>
              <p className="mt-1 flex-1 text-sm text-ink-500">{module.description}</p>

              <Button
                size="md"
                variant={module.enabled ? 'ghost' : 'primary'}
                disabled={busy === module.id || comingSoon}
                onClick={() => handleToggle(module)}
                className="mt-4 w-full justify-center"
              >
                {comingSoon ? 'Coming soon' : module.enabled ? 'Installed — Remove' : 'Install'}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
