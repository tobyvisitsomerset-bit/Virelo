import type { Request, Response, NextFunction } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../db/client.js';
import { modules, tenantModules } from '../db/schema.js';

// Mounted per-module-sub-router (see routes/tenant/crm/index.ts), same way
// requireTenantScope is mounted per-namespace — gates access based on
// tenantModules.enabled rather than just role/tenant scope. Must run after
// requireTenantScope so req.tenantId is already set.
export function requireModuleEnabled(moduleKey: string) {
  return async function (req: Request, res: Response, next: NextFunction): Promise<void> {
    const [row] = await db
      .select({ enabled: tenantModules.enabled })
      .from(tenantModules)
      .innerJoin(modules, eq(tenantModules.moduleId, modules.id))
      .where(and(eq(tenantModules.tenantId, req.tenantId!), eq(modules.key, moduleKey)));

    if (!row?.enabled) {
      res.status(403).json({ error: `The ${moduleKey} module isn't enabled for this business` });
      return;
    }
    next();
  };
}
