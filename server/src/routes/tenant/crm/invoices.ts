import { asyncRouter } from '../../../utils/asyncRouter.js';
import { requireRole } from '../../../middleware/requireRole.js';
import { logActivity } from '../../../services/activityLogService.js';
import {
  listInvoices,
  getInvoice,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  addPayment,
  deletePayment,
  membershipFeePreview,
} from '../../../services/crmInvoiceService.js';
import { getCrmSettings } from '../../../services/crmSettingsService.js';
import { streamInvoicePdf } from '../../../services/crmInvoicePdfService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const { status, contactId } = req.query;
  const invoices = await listInvoices(req.tenantId!, {
    status: typeof status === 'string' ? status : undefined,
    contactId: typeof contactId === 'string' ? contactId : undefined,
  });
  res.json({ invoices });
});

router.get('/membership-fee-preview/:tierId', async (req, res) => {
  const preview = await membershipFeePreview(req.tenantId!, req.params.tierId);
  if (!preview) {
    res.status(404).json({ error: 'Tier not found' });
    return;
  }
  res.json(preview);
});

router.get('/:invoiceId', async (req, res) => {
  const invoice = await getInvoice(req.tenantId!, req.params.invoiceId);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  res.json({ invoice });
});

router.get('/:invoiceId/pdf', async (req, res) => {
  const invoice = await getInvoice(req.tenantId!, req.params.invoiceId);
  if (!invoice || !invoice.contact) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  const settings = await getCrmSettings(req.tenantId!);
  const mode = req.query.mode === 'download' ? 'attachment' : 'inline';
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `${mode}; filename="${invoice.invoiceNumber}.pdf"`);
  streamInvoicePdf(invoice, invoice.contact, settings, res);
});

router.post('/', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const invoice = await createInvoice(req.tenantId!, req.body);
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.invoice_created',
    entityType: 'crm_invoice',
    entityId: invoice.id,
  });
  res.status(201).json({ invoice });
});

router.put('/:invoiceId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const invoice = await updateInvoice(req.tenantId!, req.params.invoiceId, req.body);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.invoice_updated',
    entityType: 'crm_invoice',
    entityId: invoice.id,
  });
  res.json({ invoice });
});

router.delete('/:invoiceId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  await deleteInvoice(req.tenantId!, req.params.invoiceId);
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.invoice_deleted',
    entityType: 'crm_invoice',
    entityId: req.params.invoiceId,
  });
  res.json({ ok: true });
});

router.post('/:invoiceId/payments', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const invoice = await addPayment(req.tenantId!, req.params.invoiceId, req.body);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  await logActivity({
    tenantId: req.tenantId!,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    supportSessionId: req.supportSession?.id ?? null,
    action: 'crm.payment_recorded',
    entityType: 'crm_invoice',
    entityId: req.params.invoiceId,
    metadata: { amountCents: req.body?.amountCents },
  });
  res.status(201).json({ invoice });
});

router.delete('/:invoiceId/payments/:paymentId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const invoice = await deletePayment(req.tenantId!, req.params.invoiceId, req.params.paymentId);
  if (!invoice) {
    res.status(404).json({ error: 'Invoice not found' });
    return;
  }
  res.json({ invoice });
});

export default router;
