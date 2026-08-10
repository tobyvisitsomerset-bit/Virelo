import { asyncRouter } from '../../../utils/asyncRouter.js';
import { requireRole } from '../../../middleware/requireRole.js';
import { logActivity } from '../../../services/activityLogService.js';
import { listContacts, getContact, createContact, updateContact, deleteContact } from '../../../services/crmContactService.js';
import { createActivity, updateActivity, deleteActivity } from '../../../services/crmActivityService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const { search, membershipStatus, tierId, renewalStatus, renewalMonth } = req.query;
  const contacts = await listContacts(req.tenantId!, {
    search: typeof search === 'string' ? search : undefined,
    membershipStatus: typeof membershipStatus === 'string' ? membershipStatus : undefined,
    tierId: typeof tierId === 'string' ? tierId : undefined,
    renewalStatus: renewalStatus === 'overdue' || renewalStatus === 'upcoming' ? renewalStatus : undefined,
    renewalMonth: typeof renewalMonth === 'string' ? renewalMonth : undefined,
  });
  res.json({ contacts });
});

router.get('/:contactId', async (req, res) => {
  const contact = await getContact(req.tenantId!, req.params.contactId);
  if (!contact) {
    res.status(404).json({ error: 'Contact not found' });
    return;
  }
  res.json({ contact });
});

router.post('/', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const contact = await createContact(req.tenantId!, req.body);
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.contact_created',
    entityType: 'crm_contact',
    entityId: contact.id,
  });
  res.status(201).json({ contact });
});

router.put('/:contactId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const contact = await updateContact(req.tenantId!, req.params.contactId, req.body);
  if (!contact) {
    res.status(404).json({ error: 'Contact not found' });
    return;
  }
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.contact_updated',
    entityType: 'crm_contact',
    entityId: contact.id,
  });
  res.json({ contact });
});

router.delete('/:contactId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  await deleteContact(req.tenantId!, req.params.contactId);
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.contact_deleted',
    entityType: 'crm_contact',
    entityId: req.params.contactId,
  });
  res.json({ ok: true });
});

router.post('/:contactId/activities', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const activity = await createActivity(req.tenantId!, { ...req.body, contactId: req.params.contactId });
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.activity_logged',
    entityType: 'crm_activity',
    entityId: activity.id,
  });
  res.status(201).json({ activity });
});

router.put('/:contactId/activities/:activityId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const activity = await updateActivity(req.tenantId!, req.params.activityId, req.body);
  if (!activity) {
    res.status(404).json({ error: 'Activity not found' });
    return;
  }
  res.json({ activity });
});

router.delete('/:contactId/activities/:activityId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  await deleteActivity(req.tenantId!, req.params.activityId);
  res.json({ ok: true });
});

export default router;
