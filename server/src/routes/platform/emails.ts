import { asyncRouter } from '../../utils/asyncRouter.js';
import { listRecentEmails } from '../../services/emailService.js';

const router = asyncRouter();

router.get('/', async (_req, res) => {
  const emails = await listRecentEmails(100);
  res.json({ emails });
});

export default router;
