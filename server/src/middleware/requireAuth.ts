import type { Request, Response, NextFunction } from 'express';
import { getSessionToken, verifySession } from './session.js';
import { getUserById } from '../services/userService.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const session = await verifySession(getSessionToken(req));
  if (!session?.uid) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const user = await getUserById(session.uid);
  if (!user || user.status !== 'active') {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  req.user = user;
  req.sessionPayload = session;
  next();
}
