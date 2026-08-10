import { Router } from 'express';
import { requireModuleEnabled } from '../../../middleware/requireModuleEnabled.js';
import contactsRouter from './contacts.js';
import tiersRouter from './tiers.js';
import invoicesRouter from './invoices.js';
import tasksRouter from './tasks.js';
import settingsRouter from './settings.js';
import dashboardRouter from './dashboard.js';
import xeroRouter from './xero.js';

const router = Router();
router.use(requireModuleEnabled('crm'));

router.use('/contacts', contactsRouter);
router.use('/tiers', tiersRouter);
router.use('/invoices', invoicesRouter);
router.use('/tasks', tasksRouter);
router.use('/settings', settingsRouter);
router.use('/dashboard', dashboardRouter);
router.use('/xero', xeroRouter);

export default router;
