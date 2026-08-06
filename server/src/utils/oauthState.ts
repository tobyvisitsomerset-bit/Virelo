import crypto from 'node:crypto';
import { getSessionSecret } from '../services/platformSettingsService.js';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes — just long enough for a consent screen

export type OAuthState = {
  tenantId: string;
  userId: string;
  userRole: 'platform_owner' | 'tenant_admin' | 'tenant_user';
  provider: string;
  exp: number;
};

// Signed, not just base64 — a forged state could otherwise let an attacker
// attribute a stolen OAuth code to an arbitrary tenant. Reuses the same
// HMAC secret as session cookies (see middleware/session.ts); this is a
// different payload shape so there's no ambiguity between the two.
export async function signOAuthState(payload: Omit<OAuthState, 'exp'>): Promise<string> {
  const full: OAuthState = { ...payload, exp: Date.now() + STATE_TTL_MS };
  const payloadB64 = Buffer.from(JSON.stringify(full)).toString('base64url');
  const secret = await getSessionSecret();
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('hex');
  return `${payloadB64}.${sig}`;
}

export async function verifyOAuthState(token: string | undefined): Promise<OAuthState | null> {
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
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString()) as OAuthState;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}
