import { asyncRouter } from '../../utils/asyncRouter.js';
import { getUserById, updateLastLogin, verifyCredentials } from '../../services/userService.js';
import { clearSessionCookie, getSessionToken, setSessionCookie, signSession, verifySession } from '../../middleware/session.js';
import { getSessionById, isSessionExpired } from '../../services/supportSessionService.js';
import { getTenantById } from '../../services/tenantService.js';

const router = asyncRouter();

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const user = await verifyCredentials(email, password);
  if (!user) {
    res.status(401).json({ error: 'Incorrect email or password' });
    return;
  }
  await updateLastLogin(user.id);
  const token = await signSession({ uid: user.id });
  setSessionCookie(req, res, token);
  res.json({ ok: true, user: { ...user, lastLoginAt: new Date() } });
});

router.get('/check', async (req, res) => {
  const session = await verifySession(getSessionToken(req));
  if (!session?.uid) {
    res.json({ authenticated: false, user: null });
    return;
  }
  const user = await getUserById(session.uid);
  if (!user || user.status !== 'active') {
    res.json({ authenticated: false, user: null });
    return;
  }

  let supportSession: { id: string; tenantId: string; tenantName: string; reason: string } | null = null;
  if (user.role === 'platform_owner' && session.supportSessionId) {
    const sessionRow = await getSessionById(session.supportSessionId);
    if (sessionRow && sessionRow.status === 'active' && sessionRow.platformOwnerId === user.id && !isSessionExpired(sessionRow)) {
      const tenant = await getTenantById(sessionRow.tenantId);
      if (tenant) {
        supportSession = { id: sessionRow.id, tenantId: tenant.id, tenantName: tenant.name, reason: sessionRow.reason };
      }
    }
  }

  res.json({ authenticated: true, user, supportSession });
});

router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

export default router;
