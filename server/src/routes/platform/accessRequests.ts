import { asyncRouter } from '../../utils/asyncRouter.js';
import {
  getAccessRequestById,
  listAccessRequests,
  rejectAccessRequest,
} from '../../services/accessRequestService.js';
import { createTenantFromAccessRequest } from '../../services/tenantService.js';
import { EmailInUseError } from '../../services/invitationService.js';
import { sendEmail } from '../../services/emailService.js';
import { config } from '../../config.js';

const router = asyncRouter();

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
  let result;
  try {
    result = await createTenantFromAccessRequest(req.params.id, req.user!.id);
  } catch (err) {
    if (err instanceof EmailInUseError) {
      res.status(409).json({ error: `${err.email} already has an account on Virelo — delete or rename that account before approving this request` });
      return;
    }
    throw err;
  }
  if (!result) {
    res.status(409).json({ error: 'This request is no longer pending' });
    return;
  }

  const inviteLink = `${config.appUrl}/invite/${result.rawToken}`;
  await sendEmail({
    to: result.user.email,
    subject: `Welcome to Virelo — ${result.tenant.name} has been approved`,
    bodyText: `Hi ${result.user.name},\n\nGreat news — your request for "${result.tenant.name}" has been reviewed and approved. Welcome to Virelo!\n\nActivate your administrator account to get started:\n\n${inviteLink}\n\nThis link expires in 7 days.\n\n— The Virelo team`,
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
