import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { dashboardPreferences } from '../db/schema.js';

export async function getHiddenWidgets(tenantId: string, userId: string): Promise<string[]> {
  const [row] = await db
    .select()
    .from(dashboardPreferences)
    .where(and(eq(dashboardPreferences.tenantId, tenantId), eq(dashboardPreferences.userId, userId)));
  return (row?.hiddenWidgets as string[] | undefined) ?? [];
}

export async function setHiddenWidgets(tenantId: string, userId: string, hiddenWidgets: string[]) {
  const [row] = await db
    .insert(dashboardPreferences)
    .values({ tenantId, userId, hiddenWidgets })
    .onConflictDoUpdate({
      target: dashboardPreferences.userId,
      set: { hiddenWidgets, updatedAt: new Date() },
    })
    .returning();
  return row;
}
