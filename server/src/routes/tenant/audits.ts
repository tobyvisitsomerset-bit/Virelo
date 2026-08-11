import { asyncRouter } from '../../utils/asyncRouter.js';
import { requireRole } from '../../middleware/requireRole.js';
import { requireModuleEnabled } from '../../middleware/requireModuleEnabled.js';
import { logActivity } from '../../services/activityLogService.js';
import { listAudits, getAuditDetail, runAudit, deleteAudit, updateIssueStatus } from '../../services/auditService.js';
import { streamAuditPdf } from '../../audits/pdf.js';

const router = asyncRouter();
router.use(requireModuleEnabled('website_audits'));

router.get('/', async (req, res) => {
  const { contactId, websiteUrl } = req.query;
  const audits = await listAudits(req.tenantId!, {
    contactId: typeof contactId === 'string' ? contactId : undefined,
    websiteUrl: typeof websiteUrl === 'string' ? websiteUrl : undefined,
  });
  res.json({ audits });
});

router.get('/:auditId', async (req, res) => {
  const audit = await getAuditDetail(req.tenantId!, req.params.auditId);
  if (!audit) {
    res.status(404).json({ error: 'Audit not found' });
    return;
  }
  res.json({ audit });
});

router.get('/:auditId/pdf', async (req, res) => {
  const audit = await getAuditDetail(req.tenantId!, req.params.auditId);
  if (!audit) {
    res.status(404).json({ error: 'Audit not found' });
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${req.query.mode === 'download' ? 'attachment' : 'inline'}; filename="audit-report.pdf"`);
  streamAuditPdf(audit, res);
});

router.post('/', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const { websiteUrl, label, contactId } = req.body || {};
  if (!websiteUrl || typeof websiteUrl !== 'string') {
    res.status(400).json({ error: 'websiteUrl is required' });
    return;
  }

  const audit = await runAudit(req.tenantId!, { websiteUrl, label: label || null, contactId: contactId || null, auditedBy: req.user!.id });

  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: audit?.status === 'completed' ? 'audit.completed' : 'audit.failed',
    entityType: 'website_audit',
    entityId: audit?.id,
    metadata: { websiteUrl, overallScore: audit?.overallScore ?? null },
  });

  res.status(201).json({ audit });
});

router.delete('/:auditId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  await deleteAudit(req.tenantId!, req.params.auditId);
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'audit.deleted',
    entityType: 'website_audit',
    entityId: req.params.auditId,
  });
  res.json({ ok: true });
});

router.put('/:auditId/issues/:issueId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const { status } = req.body || {};
  if (!['open', 'fixed', 'ignored'].includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const issue = await updateIssueStatus(req.tenantId!, req.params.auditId, req.params.issueId, status);
  if (!issue) {
    res.status(404).json({ error: 'Issue not found' });
    return;
  }
  res.json({ issue });
});

export default router;
