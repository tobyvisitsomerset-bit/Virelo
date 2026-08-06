import { asyncRouter } from '../../utils/asyncRouter.js';
import { acceptInvitation, verifyInvitation } from '../../services/invitationService.js';
import { setSessionCookie, signSession } from '../../middleware/session.js';

const router = asyncRouter();

router.get('/:token/verify', async (req, res) => {
  const preview = await verifyInvitation(req.params.token);
  if (!preview) {
    res.status(404).json({ error: 'This invitation is invalid or has expired' });
    return;
  }
  res.json({ invitation: preview });
});

router.post('/:token/accept', async (req, res) => {
  const { password } = req.body || {};
  if (!password || password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' });
    return;
  }

  const result = await acceptInvitation(req.params.token, password);
  if (!result) {
    res.status(404).json({ error: 'This invitation is invalid or has expired' });
    return;
  }

  const token = await signSession({ uid: result.user.id });
  setSessionCookie(req, res, token);
  const { passwordHash: _passwordHash, ...safeUser } = result.user;
  res.json({ ok: true, user: safeUser });
});

export default router;
