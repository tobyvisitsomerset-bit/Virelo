import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { getSessionSecret } from '../services/platformSettingsService.js';
import { parseCookies } from '../utils/cookies.js';

export const COOKIE_NAME = 'virelo_session';
const COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export type SessionPayload = {
  uid: string;
  exp: number;
  // Present only while a platform_owner is in an active Support Mode
  // session — wired up in requireTenantScope once Support Mode ships.
  supportSessionId?: string;
};

// Stateless signed cookie — {payload}.{hmac-sig} — no server-side session
// store, ported from the Toolkit's authGate.js. Payload gains
// `supportSessionId` on top of the Toolkit's plain {uid, exp}.
export async function signSession(payload: Omit<SessionPayload, 'exp'>): Promise<string> {
  const full: SessionPayload = { ...payload, exp: Date.now() + COOKIE_MAX_AGE_MS };
  const payloadB64 = Buffer.from(JSON.stringify(full)).toString('base64url');
  const secret = await getSessionSecret();
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('hex');
  return `${payloadB64}.${sig}`;
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const secret = await getSessionSecret();
  const expected = crypto.createHmac('sha256', secret).update(payloadB64).digest('hex');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString()) as SessionPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getSessionToken(req: Request): string | undefined {
  return parseCookies(req.headers.cookie)[COOKIE_NAME];
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    // req.secure reflects the real client-facing protocol once 'trust
    // proxy' is set (Railway terminates TLS at its edge) — true in
    // production, false for local HTTP dev.
    secure: req.secure,
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME);
}
