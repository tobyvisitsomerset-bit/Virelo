import { eq, sql } from 'drizzle-orm';
import { db, type Executor } from '../db/client.js';
import { crmSettings } from '../db/schema.js';

export async function getCrmSettings(tenantId: string) {
  const [row] = await db
    .insert(crmSettings)
    .values({ tenantId })
    .onConflictDoNothing({ target: crmSettings.tenantId })
    .returning();
  if (row) return row;

  const [existing] = await db.select().from(crmSettings).where(eq(crmSettings.tenantId, tenantId));
  return existing;
}

export type CrmSettingsInput = Partial<{
  orgName: string | null;
  invoiceAddress: string | null;
  invoiceEmail: string | null;
  vatNumber: string | null;
  vatRatePercent: string;
  invoicePrefix: string;
  paymentTerms: string | null;
  bankDetails: string | null;
  defaultInvoiceNotes: string | null;
  brandColor: string | null;
  companyRegistrationNumber: string | null;
}>;

export async function updateCrmSettings(tenantId: string, input: CrmSettingsInput) {
  await getCrmSettings(tenantId); // ensure the row exists
  const [row] = await db
    .update(crmSettings)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(crmSettings.tenantId, tenantId))
    .returning();
  return row;
}

// Atomically claims the next invoice number for this tenant and formats it
// as "{prefix}{5-digit zero-padded counter}" (e.g. INV-00001), mirroring
// the Toolkit's convention. The increment happens in the same UPDATE ...
// RETURNING statement so two concurrent invoice creations can't claim the
// same number.
export async function nextInvoiceNumber(tenantId: string, executor: Executor = db): Promise<string> {
  await getCrmSettings(tenantId);
  const [row] = await executor
    .update(crmSettings)
    .set({ nextInvoiceNumber: sql`${crmSettings.nextInvoiceNumber} + 1`, updatedAt: new Date() })
    .where(eq(crmSettings.tenantId, tenantId))
    .returning({ invoicePrefix: crmSettings.invoicePrefix, nextInvoiceNumber: crmSettings.nextInvoiceNumber });

  const claimed = row.nextInvoiceNumber - 1;
  return `${row.invoicePrefix}${String(claimed).padStart(5, '0')}`;
}
