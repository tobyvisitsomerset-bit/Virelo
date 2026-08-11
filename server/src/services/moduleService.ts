import { eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { modules, tenantModules } from '../db/schema.js';

export async function listModuleCatalog() {
  return db.select().from(modules).orderBy(modules.sortOrder);
}

export async function listModulesForTenant(tenantId: string) {
  const catalog = await db.select().from(modules).orderBy(modules.sortOrder);
  const assignments = await db.select().from(tenantModules).where(eq(tenantModules.tenantId, tenantId));
  const byModuleId = new Map(assignments.map((row) => [row.moduleId, row]));

  return catalog.map((module) => {
    const assignment = byModuleId.get(module.id);
    return {
      id: module.id,
      key: module.key,
      name: module.name,
      description: module.description,
      icon: module.icon,
      catalogStatus: module.status,
      enabled: assignment?.enabled ?? false,
      enabledAt: assignment?.enabledAt ?? null,
    };
  });
}

export async function setModuleEnabled(tenantId: string, moduleId: string, enabled: boolean, userId: string) {
  const [row] = await db
    .insert(tenantModules)
    .values({ tenantId, moduleId, enabled, enabledAt: enabled ? new Date() : null, enabledBy: enabled ? userId : null })
    .onConflictDoUpdate({
      target: [tenantModules.tenantId, tenantModules.moduleId],
      set: { enabled, enabledAt: enabled ? new Date() : null, enabledBy: enabled ? userId : null },
    })
    .returning();
  return row;
}

export async function seedModuleCatalog() {
  // 'available' modules can be toggled on/off by a tenant today (the
  // toggle is disabled in the UI for 'planned' ones) — Toolkit, Analytics,
  // CRM, Website Audits, Reporting, and RED TEAM have real pages behind
  // them; the rest are still placeholders. RED TEAM works fully once
  // ANTHROPIC_API_KEY is set on Railway — until then it reports itself as
  // "not connected" rather than being hidden, same graceful-disabled
  // pattern used elsewhere for unconfigured integrations.
  const seedModules = [
    { key: 'toolkit', name: 'Digital Toolkit', description: 'Audits, listings, and content management.', icon: 'audit', sortOrder: 1, status: 'available' as const },
    { key: 'analytics', name: 'Analytics', description: 'Traffic, engagement, and performance reporting.', icon: 'analytics', sortOrder: 2, status: 'available' as const },
    { key: 'crm', name: 'CRM', description: 'Contacts, invoicing, and renewals.', icon: 'crm', sortOrder: 3, status: 'available' as const },
    { key: 'ai_assistants', name: 'AI Assistants', description: 'AI-assisted content and reporting tools.', icon: 'ai', sortOrder: 4, status: 'planned' as const },
    { key: 'cms', name: 'Content Management', description: 'Manage website content and pages.', icon: 'website', sortOrder: 5, status: 'planned' as const },
    { key: 'website_audits', name: 'Website Audits', description: 'Structured website and content audits.', icon: 'audit', sortOrder: 6, status: 'available' as const },
    { key: 'reporting', name: 'Reporting', description: 'Cross-module reporting and dashboards.', icon: 'analytics', sortOrder: 7, status: 'available' as const },
    { key: 'red_team', name: 'RED TEAM', description: 'Adversarial AI governance and critique reviews.', icon: 'shield', sortOrder: 8, status: 'available' as const },
  ];

  // onConflictDoUpdate (not onConflictDoNothing) — this is a catalog table,
  // not tenant data, so it's safe and correct for a code change to this
  // array to actually take effect on the next boot rather than being
  // silently ignored because a row already exists from an earlier seed.
  for (const module of seedModules) {
    await db
      .insert(modules)
      .values(module)
      .onConflictDoUpdate({
        target: modules.key,
        set: { name: module.name, description: module.description, icon: module.icon, status: module.status, sortOrder: module.sortOrder },
      });
  }
}
