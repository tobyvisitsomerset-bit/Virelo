import { asyncRouter } from '../../utils/asyncRouter.js';
import { getHiddenWidgets, setHiddenWidgets } from '../../services/dashboardPreferencesService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const hiddenWidgets = await getHiddenWidgets(req.tenantId!, req.user!.id);
  res.json({ hiddenWidgets });
});

router.put('/', async (req, res) => {
  const { hiddenWidgets } = req.body || {};
  if (!Array.isArray(hiddenWidgets) || !hiddenWidgets.every((w) => typeof w === 'string')) {
    res.status(400).json({ error: 'hiddenWidgets must be an array of strings' });
    return;
  }
  const row = await setHiddenWidgets(req.tenantId!, req.user!.id, hiddenWidgets);
  res.json({ hiddenWidgets: row.hiddenWidgets });
});

export default router;
