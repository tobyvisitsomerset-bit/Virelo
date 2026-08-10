import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';
import { registerMetricMapper, type NormalizedMetric, CANONICAL_METRIC_LABELS } from '../metrics.js';

// Provider-specific parts of GA4 that the generic engine can't know about:
// which scopes it needs, how to turn an access token into a human-readable
// "who's connected" label, and the real API calls behind the integration
// detail page's "Test connection" button and the metric normalization proof.

export async function fetchGoogleAccountEmail(accessToken: string): Promise<string | null> {
  const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { email?: string };
  return data.email ?? null;
}

type Ga4AccountSummaries = {
  accountSummaries?: { propertySummaries?: { property?: string; displayName?: string }[] }[];
};

// Proof-of-life for the "Connected" state: confirms the token can actually
// call a real GA4 endpoint, not just that the OAuth handshake completed.
// Also the only way to discover which GA4 property to report on — there's
// no property picker UI yet, so runSync (see integrations/sync.ts) reports
// on whichever property comes back first.
export async function fetchGa4AccountSummaries(accessToken: string): Promise<Ga4AccountSummaries> {
  const res = await fetch('https://analyticsadmin.googleapis.com/v1beta/accountSummaries', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`GA4 accountSummaries failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as Ga4AccountSummaries;
}

type Ga4RunReportResponse = { rows?: { metricValues?: { value?: string }[] }[] };

// Real traffic/audience numbers for the last 30 days from GA4's Data API —
// this is what actually proves the metric normalization layer (see
// integrations/metrics.ts), not just the account-metadata call above.
export async function fetchGa4Report(accessToken: string, propertyId: string): Promise<Ga4RunReportResponse> {
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/${propertyId}:runReport`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
      metrics: [{ name: 'sessions' }, { name: 'activeUsers' }],
    }),
  });
  if (!res.ok) throw new Error(`GA4 runReport failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as Ga4RunReportResponse;
}

export function mapGa4Metrics(raw: unknown): NormalizedMetric[] {
  const data = raw as Ga4RunReportResponse;
  const values = data.rows?.[0]?.metricValues;
  if (!values) return [];
  const [sessions, activeUsers] = values;
  const metrics: NormalizedMetric[] = [];
  if (sessions?.value) {
    metrics.push({ key: 'traffic', label: CANONICAL_METRIC_LABELS.traffic, sourceLabel: 'Sessions', value: Number(sessions.value), provider: 'ga4' });
  }
  if (activeUsers?.value) {
    metrics.push({ key: 'audience', label: CANONICAL_METRIC_LABELS.audience, sourceLabel: 'Active users', value: Number(activeUsers.value), provider: 'ga4' });
  }
  return metrics;
}
registerMetricMapper('ga4', mapGa4Metrics);

export const ga4Provider: OAuthProviderConfig = {
  key: 'ga4',
  name: 'Google Analytics 4',
  authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  scopes: ['openid', 'email', 'https://www.googleapis.com/auth/analytics.readonly'],
  requiredEnvVars: ['GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET'],
  clientId: () => config.googleOAuthClientId,
  clientSecret: () => config.googleOAuthClientSecret,
  redirectUri: () => `${config.appUrl}/api/public/oauth/callback/ga4`,
  extraAuthParams: {
    access_type: 'offline', // required to receive a refresh token
    prompt: 'consent', // forces refresh token issuance even on repeat connects
  },
  fetchAccountLabel: fetchGoogleAccountEmail,
  syncFrequencyMinutes: 60,
  supportsStandardRefresh: true,
};
