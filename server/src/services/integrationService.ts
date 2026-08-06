import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { integrations } from '../db/schema.js';
import { INTEGRATION_PROVIDERS, type IntegrationProviderKey } from '../constants/integrationProviders.js';

export async function listIntegrationsForTenant(tenantId: string) {
  const rows = await db.select().from(integrations).where(eq(integrations.tenantId, tenantId));
  const byProvider = new Map(rows.map((row) => [row.provider, row]));

  return INTEGRATION_PROVIDERS.map((provider) => {
    const existing = byProvider.get(provider.key);
    return {
      provider: provider.key,
      name: provider.name,
      description: provider.description,
      status: existing?.status ?? 'not_connected',
      connectedAt: existing?.connectedAt ?? null,
      lastSyncedAt: existing?.lastSyncedAt ?? null,
    };
  });
}

export async function connectIntegration(tenantId: string, provider: IntegrationProviderKey, userId: string) {
  const [row] = await db
    .insert(integrations)
    .values({ tenantId, provider, status: 'connected', connectedBy: userId, connectedAt: new Date() })
    .onConflictDoUpdate({
      target: [integrations.tenantId, integrations.provider],
      set: { status: 'connected', connectedBy: userId, connectedAt: new Date(), updatedAt: new Date() },
    })
    .returning();
  return row;
}

export async function disconnectIntegration(tenantId: string, provider: IntegrationProviderKey) {
  const [row] = await db
    .update(integrations)
    .set({ status: 'disabled', updatedAt: new Date() })
    .where(and(eq(integrations.tenantId, tenantId), eq(integrations.provider, provider)))
    .returning();
  return row ?? null;
}
