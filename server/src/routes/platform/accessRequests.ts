import { Router } from 'express';
import {
  getAccessRequestById,
  listAccessRequests,
  rejectAccessRequest,
} from '../../services/accessRequestService.js';
import { createTenantFromAccessRequest } from '../../services/tenantService.js';
import { sendEmail } from '../../services/emailService.js';
import { config } from '../../config.js';

const router = Router();

router.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const requests = await listAccessRequests(status as 'pending' | 'approved' | 'rejected' | undefined);
  res.json({ requests });
});

router.get('/:id', async (req, res) => {
  const request = await getAccessRequestById(req.params.id);
  if (!request) {
    res.status(404).json({ error: 'Access request not found' });
    return;
  }
  res.json({ request });
});

router.post('/:id/approve', async (req, res) => {
  const result = await createTenantFromAccessRequest(req.params.id, req.user!.id);
  if (!result) {
    res.status(409).json({ error: 'This request is no longer pending' });
    return;
  }

  const inviteLink = `${config.appUrl}/invite/${result.rawToken}`;
  await sendEmail({
    to: result.user.email,
    subject: `You're invited to set up ${result.tenant.name} on Virelo`,
    bodyText: `Hi ${result.user.name},\n\nYour organisation "${result.tenant.name}" has been approved on Virelo. Activate your administrator account here:\n\n${inviteLink}\n\nThis link expires in 7 days.`,
    templateKey: 'tenant_admin_invitation',
    relatedEntityType: 'invitation',
    relatedEntityId: result.invitation.id,
  });

  res.json({ ok: true, tenant: result.tenant });
});

router.post('/:id/reject', async (req, res) => {
  const { reason } = req.body || {};
  const rejected = await rejectAccessRequest(req.params.id, req.user!.id, reason);
  if (!rejected) {
    res.status(409).json({ error: 'This request is no longer pending' });
    return;
  }
  res.json({ ok: true });
});

export default router;
