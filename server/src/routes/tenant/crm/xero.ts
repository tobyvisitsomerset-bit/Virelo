import { asyncRouter } from '../../../utils/asyncRouter.js';
import { getValidAccessToken } from '../../../services/integrationService.js';
import { fetchXeroInvoices } from '../../../integrations/providers/xero.js';

const router = asyncRouter();

// Read-only Xero invoice dashboard, kept as a CRM-specific route rather
// than squeezed into the generic integrations NormalizedMetric/DetailTable
// system — this needs a richer shape than that system's 3-column table.
// Reuses the same token storage/refresh as the Integrations page (no
// separate Xero connect flow) — see integrations/providers/xero.ts for the
// OAuth config this token came from.
router.get('/', async (req, res) => {
  const accessToken = await getValidAccessToken(req.tenantId!, 'xero');
  if (!accessToken) {
    res.json({ connected: false });
    return;
  }

  try {
    const data = await fetchXeroInvoices(accessToken);
    res.json({ connected: true, ...data });
  } catch (err) {
    res.json({ connected: true, error: err instanceof Error ? err.message : 'Failed to load Xero invoices' });
  }
});

export default router;
