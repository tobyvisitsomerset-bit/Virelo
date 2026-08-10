import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, type IntegrationReadiness, type IntegrationStatus } from '../../lib/api.ts';
import { Button } from '../../components/Button.tsx';
import { BrandIcon } from '../../components/BrandIcon.tsx';
import { getDisplayStats } from '../../content/mockIntegrationData.ts';
import { groupByCategory } from '../../lib/integrationCategories.ts';

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'You cancelled the authorization — nothing was connected.',
  invalid_state: 'That connection attempt expired or was invalid. Please try again.',
  missing_code: 'The provider did not return an authorization code. Please try again.',
  unsupported_provider: 'That provider is not connectable yet.',
};

const READINESS_BADGE: Record<IntegrationReadiness, { label: string; className: string }> = {
  coming_soon: { label: 'Coming soon', className: 'bg-ink-100 text-ink-500' },
  requires_credentials: { label: 'Requires setup', className: 'bg-ink-100 text-ink-500' },
  requires_approval: { label: 'Ready — pending approval', className: 'bg-amber-50 text-amber-700' },
  ready: { label: 'Ready to connect', className: 'bg-ink-100 text-ink-600' },
  connected: { label: 'Connected', className: 'bg-emerald-50 text-emerald-700' },
  error: { label: 'Sync error', className: 'bg-red-50 text-red-700' },
  expired: { label: 'Expired', className: 'bg-amber-50 text-amber-700' },
};

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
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

  async function handleSync(provider: string) {
    setBusy(provider);
    setTestResult(null);
    try {
      const result = await api.testIntegration(provider);
      const metrics = (result.summary as { metrics?: { label: string; value: number }[] })?.metrics ?? [];
      setTestResult({
        provider,
        ok: true,
        message: metrics.length > 0 ? `Synced — ${metrics.map((m) => `${m.label.toLowerCase()} ${m.value.toLocaleString()}`).join(', ')}.` : 'Synced successfully.',
      });
      await load();
    } catch (err) {
      setTestResult({ provider, ok: false, message: err instanceof Error ? err.message : 'Sync failed' });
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
                const readiness = integration.readiness;
                const badge = READINESS_BADGE[readiness];
                const isBusy = busy === integration.provider;
                const { stats: displayStats, isLive } = getDisplayStats(integration);

                return (
                  <div key={integration.provider} className="flex flex-col rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
                    <div className="flex items-start gap-3">
                      <BrandIcon name={integration.name} slug={integration.iconSlug} />
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-ink-900">{integration.name}</p>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${badge.className}`}>{badge.label}</span>
                        </div>
                        <p className="mt-1 text-sm text-ink-500">{integration.description}</p>
                        {integration.accountLabel && <p className="mt-1 text-xs text-ink-400">Connected as {integration.accountLabel}</p>}
                        {connected && integration.lastSyncedAt && (
                          <p className="mt-1 text-xs text-ink-400">Last synced {formatRelativeTime(integration.lastSyncedAt)}</p>
                        )}
                        {readiness === 'error' && integration.lastSyncError && (
                          <p className="mt-1 text-xs text-red-600">Sync error: {integration.lastSyncError}</p>
                        )}
                        {readiness === 'expired' && (
                          <p className="mt-1 text-xs text-amber-600">This connection has expired — reconnect to keep syncing.</p>
                        )}
                        {readiness === 'requires_approval' && (
                          <p className="mt-1 text-xs text-amber-600">May require additional approval from {integration.name} before it works fully.</p>
                        )}
                        {integration.oauthSupported && (
                          <p className="mt-2 text-[11px] text-ink-400">
                            Secured via official OAuth — no API keys or passwords needed from you.
                            {integration.requiredScopes && integration.requiredScopes.length > 0 && (
                              <> Requests: {integration.requiredScopes.filter((s) => !['openid', 'email', 'profile'].includes(s)).join(', ')}.</>
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {integration.oauthSupported ? (
                        <>
                          {(readiness === 'ready' || readiness === 'requires_approval') && (
                            <Button size="md" variant="primary" className="w-fit" href={api.oauthStartUrl(integration.provider)}>
                              Connect with {integration.name}
                            </Button>
                          )}
                          {readiness === 'expired' && (
                            <Button size="md" variant="primary" className="w-fit" href={api.oauthStartUrl(integration.provider)}>
                              Reconnect
                            </Button>
                          )}
                          {(readiness === 'coming_soon' || readiness === 'requires_credentials') && (
                            <Button size="md" variant="ghost" disabled className="w-fit">
                              {badge.label}
                            </Button>
                          )}
                          {(connected || readiness === 'error' || readiness === 'expired') && (
                            <Button size="md" variant="ghost" disabled={isBusy} onClick={() => handleToggle(integration.provider, true)} className="w-fit">
                              Disconnect
                            </Button>
                          )}
                          {(readiness === 'connected' || readiness === 'error') && (
                            <Button size="md" variant="ghost" disabled={isBusy} onClick={() => handleSync(integration.provider)} className="w-fit">
                              {isBusy ? 'Syncing…' : readiness === 'error' ? 'Retry sync' : 'Sync now'}
                            </Button>
                          )}
                        </>
                      ) : connected ? (
                        // Already connected (e.g. an existing mock-demo
                        // integration) — still disconnectable even though
                        // it has no real OAuth config, so nothing gets
                        // stranded in a connected state with no way out.
                        <Button size="md" variant="ghost" disabled={isBusy} onClick={() => handleToggle(integration.provider, true)} className="w-fit">
                          Disconnect
                        </Button>
                      ) : (
                        // No registered OAuth config and not already
                        // connected — genuinely not connectable yet, so no
                        // Connect button pretending otherwise.
                        <Button size="md" variant="ghost" disabled className="w-fit">
                          Coming soon
                        </Button>
                      )}
                    </div>

                    {testResult && testResult.provider === integration.provider && (
                      <p className={`mt-3 text-xs ${testResult.ok ? 'text-emerald-600' : 'text-red-600'}`}>{testResult.message}</p>
                    )}

                    {connected && displayStats.length > 0 && (
                      <div className={`mt-4 rounded-xl border p-4 ${isLive ? 'border-emerald-100 bg-emerald-50/40' : 'border-dashed border-ink-200 bg-ink-50'}`}>
                        <p className={`text-[11px] font-semibold uppercase tracking-wide ${isLive ? 'text-emerald-700' : 'text-ink-400'}`}>
                          {isLive ? 'Live data' : 'Sample preview — not live data'}
                        </p>
                        <div className="mt-2 grid grid-cols-3 gap-3">
                          {displayStats.map((stat) => (
                            <div key={stat.label}>
                              <p className="text-base font-bold text-ink-900">{stat.value}</p>
                              <p className="text-[11px] text-ink-500">{stat.label}</p>
                            </div>
                          ))}
                        </div>
                        <Link to={`/tenant/integrations/${integration.provider}`} className="mt-3 inline-block text-xs font-medium text-brand-600 hover:text-brand-700">
                          View details →
                        </Link>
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
