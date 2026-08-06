import { Router } from 'express';
import accessRequestsRouter from './accessRequests.js';
import tenantsRouter from './tenants.js';
import supportSessionsRouter from './supportSessions.js';
import activityLogsRouter from './activityLogs.js';
import subscriptionPlansRouter from './subscriptionPlans.js';
import emailsRouter from './emails.js';

// Sub-routers are added here as each build phase lands. Auth + role gating
// is applied once, at the mount point in index.ts, not per sub-router.
const router = Router();
router.use('/access-requests', accessRequestsRouter);
router.use('/tenants', tenantsRouter);
router.use('/support-sessions', supportSessionsRouter);
router.use('/activity-logs', activityLogsRouter);
router.use('/subscription-plans', subscriptionPlansRouter);
router.use('/emails', emailsRouter);

export default router;
