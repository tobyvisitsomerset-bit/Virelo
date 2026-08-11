import { Router } from 'express';
import overviewRouter from './overview.js';
import usersRouter from './users.js';
import settingsRouter from './settings.js';
import onboardingRouter from './onboarding.js';
import activityLogsRouter from './activityLogs.js';
import supportHistoryRouter from './supportHistory.js';
import integrationsRouter from './integrations.js';
import modulesRouter from './modules.js';
import billingRouter from './billing.js';
import dashboardPreferencesRouter from './dashboardPreferences.js';
import crmRouter from './crm/index.js';
import auditsRouter from './audits.js';
import reportingRouter from './reporting.js';
import redTeamRouter from './redTeam.js';

// Sub-routers are added here as each build phase lands. Auth + role +
// tenant-scope gating is applied once, at the mount point in index.ts, not
// per sub-router.
const router = Router();
router.use('/overview', overviewRouter);
router.use('/users', usersRouter);
router.use('/settings', settingsRouter);
router.use('/onboarding', onboardingRouter);
router.use('/activity-logs', activityLogsRouter);
router.use('/support-history', supportHistoryRouter);
router.use('/integrations', integrationsRouter);
router.use('/modules', modulesRouter);
router.use('/billing', billingRouter);
router.use('/dashboard-preferences', dashboardPreferencesRouter);
router.use('/crm', crmRouter);
router.use('/audits', auditsRouter);
router.use('/reporting', reportingRouter);
router.use('/redteam', redTeamRouter);

export default router;
