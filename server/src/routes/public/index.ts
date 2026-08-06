import { Router } from 'express';
import authRouter from './auth.js';
import requestAccessRouter from './requestAccess.js';
import invitationsRouter from './invitations.js';

const router = Router();
router.use('/auth', authRouter);
router.use('/request-access', requestAccessRouter);
router.use('/invitations', invitationsRouter);

export default router;
