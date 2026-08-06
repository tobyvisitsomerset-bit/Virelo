import { Router } from 'express';
import { submitAccessRequest } from '../../services/accessRequestService.js';

const router = Router();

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
