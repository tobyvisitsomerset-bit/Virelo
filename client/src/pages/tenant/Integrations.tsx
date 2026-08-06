import { useCallback, useEffect, useState } from 'react';
import { api, type IntegrationStatus } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

export default function Integrations() {
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await api.tenantIntegrations();
    setIntegrations(result.integrations);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleToggle(provider: string, connected: boolean) {
    setBusy(provider);
    try {
      if (connected) {
        await api.disconnectIntegration(provider);
      } else {
        await api.connectIntegration(provider);
      }
      await load();
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Integrations</h1>
      <p className="mt-1 text-sm text-ink-500">
        Connect the services your business already uses. This is a preview of the framework — real connections are
        coming soon.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {integrations.map((integration) => {
          const connected = integration.status === 'connected';
          return (
            <div key={integration.provider} className="flex flex-col rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-ink-900">{integration.name}</p>
                  <p className="mt-1 text-sm text-ink-500">{integration.description}</p>
                </div>
                <StatusBadge status={integration.status} />
              </div>
              <Button
                size="md"
                variant={connected ? 'ghost' : 'primary'}
                disabled={busy === integration.provider}
                onClick={() => handleToggle(integration.provider, connected)}
                className="mt-4 w-fit"
              >
                {connected ? 'Disconnect' : 'Connect'}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
