import { asyncRouter } from '../../utils/asyncRouter.js';
import { requireModuleEnabled } from '../../middleware/requireModuleEnabled.js';
import { getReportingSummary } from '../../services/reportingService.js';

const router = asyncRouter();
router.use(requireModuleEnabled('reporting'));

router.get('/', async (req, res) => {
  const summary = await getReportingSummary(req.tenantId!);
  res.json(summary);
});

export default router;
