import { asyncRouter } from '../../utils/asyncRouter.js';
import { signUpTenant } from '../../services/tenantService.js';
import { EmailInUseError } from '../../services/invitationService.js';
import { setSessionCookie, signSession } from '../../middleware/session.js';

const router = asyncRouter();

router.post('/', async (req, res) => {
  const { companyName, contactName, email, password, industry, website, employeeCount } = req.body || {};

  if (!companyName || !contactName || !email) {
    res.status(400).json({ error: 'Company name, your name, and email are required' });
    return;
  }
  if (!password || password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters' });
    return;
  }

  let result;
  try {
    result = await signUpTenant({ companyName, contactName, email, password, industry, website, employeeCount });
  } catch (err) {
    if (err instanceof EmailInUseError) {
      res.status(409).json({ error: `An account with the email ${err.email} already exists` });
      return;
    }
    throw err;
  }

  const token = await signSession({ uid: result.user.id });
  setSessionCookie(req, res, token);
  const { passwordHash: _passwordHash, ...safeUser } = result.user;
  res.status(201).json({ ok: true, user: safeUser });
});

export default router;
