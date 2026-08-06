import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, type IntegrationStatus } from '../../lib/api.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { MOCK_INTEGRATION_DATA } from '../../content/mockIntegrationData.ts';

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'You cancelled the authorization — nothing was connected.',
  invalid_state: 'That connection attempt expired or was invalid. Please try again.',
  missing_code: 'The provider did not return an authorization code. Please try again.',
  unsupported_provider: 'That provider is not connectable yet.',
};

const CATEGORY_ORDER = ['Marketing & Website', 'Social Media', 'Email Marketing', 'CRM & Sales', 'Ecommerce', 'Productivity', 'Bookings', 'Accounting'];

function groupByCategory(integrations: IntegrationStatus[]): [string, IntegrationStatus[]][] {
  const groups = new Map<string, IntegrationStatus[]>();
  for (const integration of integrations) {
    const list = groups.get(integration.category) ?? [];
    list.push(integration);
    groups.set(integration.category, list);
  }
  return CATEGORY_ORDER.filter((category) => groups.has(category)).map((category) => [category, groups.get(category)!]);
}

export default function Integrations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ provider: string; ok: boolean; message: string } | null>(null);

  const load = useCallback(async () => {
    const result = await api.tenantIntegrations();
    setIntegrations(result.integrations);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // After the OAuth callback redirects back here with ?connected=ga4 or
  // ?integration_error=..., surface it once and clear the query params.
  const connectedProvider = searchParams.get('connected');
  const errorCode = searchParams.get('integration_error');
  useEffect(() => {
    if (connectedProvider || errorCode) {
      setSearchParams({}, { replace: true });
    }
  }, [connectedProvider, errorCode, setSearchParams]);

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

  async function handleTest(provider: string) {
    setBusy(provider);
    setTestResult(null);
    try {
      const result = await api.testIntegration(provider);
      const count = Array.isArray((result.summary as { accountSummaries?: unknown[] })?.accountSummaries)
        ? (result.summary as { accountSummaries: unknown[] }).accountSummaries.length
        : 0;
      setTestResult({ provider, ok: true, message: `Connection works — found ${count} GA4 account${count === 1 ? '' : 's'}.` });
    } catch (err) {
      setTestResult({ provider, ok: false, message: err instanceof Error ? err.message : 'Test failed' });
    } finally {
      setBusy(null);
    }
  }

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink-900">Integrations</h1>
      <p className="mt-1 text-sm text-ink-500">
        Connect the services your business already uses. You'll sign in on the provider's own page — Virelo never
        sees or stores your password.
      </p>

      {connectedProvider && <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Connected successfully.</p>}
      {errorCode && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {ERROR_MESSAGES[errorCode] ?? 'Something went wrong connecting that integration.'}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-10">
        {groupByCategory(integrations).map(([category, items]) => (
          <div key={category}>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">{category}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {items.map((integration) => {
                const connected = integration.status === 'connected';
                return (
                  <div key={integration.provider} className="flex flex-col rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                    <div className="flex items-start gap-3">
                      <BrandIcon name={integration.name} slug={integration.iconSlug} />
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-ink-900">{integration.name}</p>
                          <StatusBadge status={integration.status} />
                        </div>
                        <p className="mt-1 text-sm text-ink-500">{integration.description}</p>
                        {integration.accountLabel && <p className="mt-1 text-xs text-ink-400">Connected as {integration.accountLabel}</p>}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {integration.oauthSupported ? (
                        connected ? (
                          <Button size="md" variant="ghost" disabled={busy === integration.provider} onClick={() => handleToggle(integration.provider, true)} className="w-fit">
                            Disconnect
                          </Button>
                        ) : (
                          <Button
                            size="md"
                            variant="primary"
                            className="w-fit"
                            // Real navigation, not a fetch — this needs to leave
                            // the SPA and go through the provider's consent screen.
                            href={api.oauthStartUrl(integration.provider)}
                          >
                            Connect with Google
                          </Button>
                        )
                      ) : (
                        <Button
                          size="md"
                          variant={connected ? 'ghost' : 'primary'}
                          disabled={busy === integration.provider}
                          onClick={() => handleToggle(integration.provider, connected)}
                          className="w-fit"
                        >
                          {connected ? 'Disconnect' : 'Connect'}
                        </Button>
                      )}

                      {integration.oauthSupported && connected && (
                        <Button size="md" variant="ghost" disabled={busy === integration.provider} onClick={() => handleTest(integration.provider)} className="w-fit">
                          Test connection
                        </Button>
                      )}
                    </div>

                    {testResult && testResult.provider === integration.provider && (
                      <p className={`mt-3 text-xs ${testResult.ok ? 'text-emerald-600' : 'text-red-600'}`}>{testResult.message}</p>
                    )}

                    {connected && MOCK_INTEGRATION_DATA[integration.provider] && (
                      <div className="mt-4 rounded-xl border border-dashed border-ink-200 bg-ink-50 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                          Sample preview — not live data
                        </p>
                        <div className="mt-2 grid grid-cols-3 gap-3">
                          {MOCK_INTEGRATION_DATA[integration.provider].map((stat) => (
                            <div key={stat.label}>
                              <p className="text-base font-bold text-ink-900">{stat.value}</p>
                              <p className="text-[11px] text-ink-500">{stat.label}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
