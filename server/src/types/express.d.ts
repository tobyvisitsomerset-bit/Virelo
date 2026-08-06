import type { SafeUser } from '../services/userService.js';
import type { SessionPayload } from '../middleware/session.js';

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
      sessionPayload?: SessionPayload;
      tenantId?: string;
      supportSession?: { id: string; tenantId: string; reason: string };
    }
  }
}

export {};
