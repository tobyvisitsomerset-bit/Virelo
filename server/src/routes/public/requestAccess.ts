import { asyncRouter } from '../../utils/asyncRouter.js';
import { submitAccessRequest } from '../../services/accessRequestService.js';

const router = asyncRouter();

router.post('/', async (req, res) => {
  const { companyName, contactName, email, website, phone, industry, employeeCount, reason } = req.body || {};

  if (!companyName || !contactName || !email) {
    res.status(400).json({ error: 'Company name, contact name, and email are required' });
    return;
  }

  await submitAccessRequest({ companyName, contactName, email, website, phone, industry, employeeCount, reason });
  res.status(201).json({ ok: true });
});

export default router;
