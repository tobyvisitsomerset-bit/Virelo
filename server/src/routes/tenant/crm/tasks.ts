import { asyncRouter } from '../../../utils/asyncRouter.js';
import { requireRole } from '../../../middleware/requireRole.js';
import { listTasks, createTask, updateTask, deleteTask } from '../../../services/crmTaskService.js';

const router = asyncRouter();

router.get('/', async (req, res) => {
  const { status, assignedTo, contactId, overdue, upcoming } = req.query;
  const tasks = await listTasks(req.tenantId!, {
    status: typeof status === 'string' ? status : undefined,
    assignedTo: typeof assignedTo === 'string' ? assignedTo : undefined,
    contactId: typeof contactId === 'string' ? contactId : undefined,
    overdue: overdue === 'true',
    upcoming: upcoming === 'true',
  });
  res.json({ tasks });
});

router.post('/', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const task = await createTask(req.tenantId!, req.body);
  res.status(201).json({ task });
});

router.put('/:taskId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  const task = await updateTask(req.tenantId!, req.params.taskId, req.body);
  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json({ task });
});

router.delete('/:taskId', requireRole('tenant_admin', 'platform_owner'), async (req, res) => {
  await deleteTask(req.tenantId!, req.params.taskId);
  res.json({ ok: true });
});

export default router;
