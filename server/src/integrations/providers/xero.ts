import { config } from '../../config.js';
import type { OAuthProviderConfig } from '../types.js';

// Xero follows standard OAuth2 + refresh_token grant, so this fits the
// generic engine cleanly. `offline_access` is required to get a refresh
// token at all. Scopes deliberately match what the Toolkit's own (separate,
// already-working) Xero integration settled on after hitting real
// `invalid_scope` errors: `openid`/`profile`/`email` are omitted (this app
// doesn't need an OIDC identity, the org/tenant name comes from
// GET /connections instead — see fetchXeroTenantName below — and including
// them errored for that app), and the old blanket `accounting.transactions`
// scope is avoided in favour of the granular `accounting.invoices.read` +
// `accounting.contacts.read` (Xero split the broad scope into ~10 granular
// ones; apps created after the split can only use the new names).
export const xeroProvider: OAuthProviderConfig = {
  key: 'xero',
  name: 'Xero',
  authorizeUrl: 'https://login.xero.com/identity/connect/authorize',
  tokenUrl: 'https://identity.xero.com/connect/token',
  scopes: ['accounting.invoices.read', 'accounting.contacts.read', 'offline_access'],
  requiredEnvVars: ['XERO_CLIENT_ID', 'XERO_CLIENT_SECRET'],
  clientId: () => config.xeroClientId,
  clientSecret: () => config.xeroClientSecret,
  redirectUri: () => `${config.appUrl}/api/public/oauth/callback/xero`,
  fetchAccountLabel: fetchXeroTenantName,
  syncFrequencyMinutes: 240, // accounting data changes far less often than social/analytics
  supportsStandardRefresh: true,
};

type XeroConnection = { tenantId: string; tenantName: string };

// Xero's OAuth exchange doesn't return which org (tenant) was authorized —
// that's a separate call. The first connection is used unconditionally, no
// multi-org picker, matching the Toolkit's proven approach.
async function fetchXeroConnections(accessToken: string): Promise<XeroConnection[]> {
  const res = await fetch('https://api.xero.com/connections', { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`Xero /connections failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as XeroConnection[];
}

export async function fetchXeroTenantName(accessToken: string): Promise<string | null> {
  const connections = await fetchXeroConnections(accessToken);
  return connections[0]?.tenantName ?? null;
}

type XeroInvoice = {
  InvoiceID: string;
  InvoiceNumber: string;
  Contact?: { Name?: string };
  AmountDue: number;
  Total: number;
  DueDate?: string;
  Status: string;
};

export type XeroInvoiceSummary = {
  id: string;
  number: string;
  contact: string;
  amountDueCents: number;
  totalCents: number;
  dueDate: string | null;
  status: string;
  overdue: boolean;
};

export type XeroInvoicesResult = {
  tenantName: string | null;
  count: number;
  totalOutstandingCents: number;
  overdueCount: number;
  invoices: XeroInvoiceSummary[];
};

// Read-only — nothing here ever writes back to Xero. Pulls unpaid sales
// invoices (AUTHORISED, i.e. sent-but-unpaid; excludes Draft/Voided/Paid),
// same query the Toolkit's proven dashboard used.
export async function fetchXeroInvoices(accessToken: string): Promise<XeroInvoicesResult> {
  const connections = await fetchXeroConnections(accessToken);
  const connection = connections[0];
  if (!connection) return { tenantName: null, count: 0, totalOutstandingCents: 0, overdueCount: 0, invoices: [] };

  const res = await fetch(
    `https://api.xero.com/api.xro/2.0/Invoices?where=${encodeURIComponent('Type=="ACCREC" AND Status=="AUTHORISED"')}&order=DueDate ASC`,
    { headers: { Authorization: `Bearer ${accessToken}`, 'Xero-tenant-id': connection.tenantId, Accept: 'application/json' } }
  );
  if (!res.ok) throw new Error(`Xero /Invoices failed: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { Invoices?: XeroInvoice[] };
  const now = Date.now();

  const invoices: XeroInvoiceSummary[] = (data.Invoices ?? []).map((inv) => {
    const dueDate = inv.DueDate ? new Date(inv.DueDate) : null;
    return {
      id: inv.InvoiceID,
      number: inv.InvoiceNumber,
      contact: inv.Contact?.Name ?? 'Unknown',
      amountDueCents: Math.round(inv.AmountDue * 100),
      totalCents: Math.round(inv.Total * 100),
      dueDate: dueDate ? dueDate.toISOString().slice(0, 10) : null,
      status: inv.Status,
      overdue: Boolean(dueDate && dueDate.getTime() < now),
    };
  });

  return {
    tenantName: connection.tenantName,
    count: invoices.length,
    totalOutstandingCents: invoices.reduce((sum, i) => sum + i.amountDueCents, 0),
    overdueCount: invoices.filter((i) => i.overdue).length,
    invoices,
  };
}
