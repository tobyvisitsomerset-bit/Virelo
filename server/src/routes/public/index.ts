import { Router } from 'express';
import authRouter from './auth.js';
import signupRouter from './signup.js';
import invitationsRouter from './invitations.js';
import oauthCallbackRouter from './oauthCallback.js';

const router = Router();
router.use('/auth', authRouter);
router.use('/signup', signupRouter);
router.use('/invitations', invitationsRouter);
router.use('/oauth', oauthCallbackRouter);

export default router;
