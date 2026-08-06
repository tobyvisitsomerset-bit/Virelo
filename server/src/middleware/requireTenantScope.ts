import type { Request, Response, NextFunction } from 'express';
import { forceEndSession, getSessionById, isSessionExpired } from '../services/supportSessionService.js';

// The single chokepoint that resolves req.tenantId — every tenant-scoped
// service function takes tenantId as its first argument, and this
// middleware is the only place that produces it, so a new route under
// routes/tenant/* can't accidentally query without tenant scoping.
//
// tenant_admin/tenant_user resolve from their own account. platform_owner
// only gets through while in an active, non-expired Support Mode session —
// see db/schema.ts support_sessions and middleware/session.ts's
// `supportSessionId` cookie payload field.
export async function requireTenantScope(req: Request, res: Response, next: NextFunction): Promise<void> {
  const user = req.user!;

  if (user.role === 'tenant_admin' || user.role === 'tenant_user') {
    req.tenantId = user.tenantId!;
    next();
    return;
  }

  if (user.role === 'platform_owner') {
    const supportSessionId = req.sessionPayload?.supportSessionId;
    if (!supportSessionId) {
      res.status(403).json({ error: 'Enter Support Mode to access tenant data' });
      return;
    }
    const session = await getSessionById(supportSessionId);
    if (!session || session.status !== 'active' || session.platformOwnerId !== user.id) {
      res.status(403).json({ error: 'Support session is no longer active' });
      return;
    }
    if (isSessionExpired(session)) {
      await forceEndSession(session.id);
      res.status(403).json({ error: 'Support session expired — please start a new one' });
      return;
    }
    req.tenantId = session.tenantId;
    req.supportSession = { id: session.id, tenantId: session.tenantId, reason: session.reason };
    next();
    return;
  }

  res.status(403).json({ error: 'No tenant scope available for this account' });
}
