import { asyncRouter } from '../../utils/asyncRouter.js';
import { db } from '../../db/client.js';
import { listUsersByTenant } from '../../services/userService.js';
import { createUserInvitation, EmailInUseError } from '../../services/invitationService.js';
import { getTenantById } from '../../services/tenantService.js';
import { sendEmail } from '../../services/emailService.js';
import { logActivity } from '../../services/activityLogService.js';
import { requireRole } from '../../middleware/requireRole.js';
import { config } from '../../config.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const users = await listUsersByTenant(req.tenantId!);
  res.json({ users });
});

// platform_owner is allowed here too — reaching this point at all already
// means requireTenantScope verified an active Support Mode session, so
// they're acting with tenant_admin-equivalent privilege for this tenant.
router.post('/invite', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const { email, name, role } = req.body || {};
  if (!email || !name) {
    res.status(400).json({ error: 'Name and email are required' });
    return;
  }
  const invitedRole = role === 'tenant_admin' ? 'tenant_admin' : 'tenant_user';

  const tenant = await getTenantById(req.tenantId!);
  let invited;
  try {
    invited = await createUserInvitation(db, {
      tenantId: req.tenantId!,
      email,
      name,
      role: invitedRole,
      invitedBy: req.user!.id,
    });
  } catch (err) {
    if (err instanceof EmailInUseError) {
      res.status(409).json({ error: 'An account with that email already exists' });
      return;
    }
    throw err;
  }
  const { user, invitation, rawToken } = invited;

  const inviteLink = `${config.appUrl}/invite/${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: `You're invited to join ${tenant?.name ?? 'your team'} on Virelo`,
    bodyText: `Hi ${name},\n\nYou've been invited to join ${tenant?.name ?? 'your team'} on Virelo. Activate your account here:\n\n${inviteLink}\n\nThis link expires in 7 days.`,
    templateKey: 'tenant_user_invitation',
    relatedEntityType: 'invitation',
    relatedEntityId: invitation.id,
  });

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'user.invited',
    entityType: 'user',
    entityId: user.id,
    metadata: { email: user.email, role: invitedRole },
  });

  res.status(201).json({ ok: true });
});

export default router;
