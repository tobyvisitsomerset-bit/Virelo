import type { Request, Response, NextFunction } from 'express';
import type { SafeUser } from '../services/userService.js';

export function requireRole(...roles: SafeUser['role'][]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    next();
  };
}
