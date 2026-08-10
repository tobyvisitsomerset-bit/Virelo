import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type CrmContact, type CrmTask, type CrmTaskPriority, type CrmTaskStatus } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { Button } from '../../components/Button.tsx';

const COLUMNS: { key: CrmTaskStatus; label: string }[] = [
  { key: 'to_do', label: 'To do' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

const PRIORITY_CLASSES: Record<CrmTaskPriority, string> = {
  low: 'bg-ink-100 text-ink-500',
  medium: 'bg-amber-50 text-amber-700',
  high: 'bg-red-50 text-red-700',
};

export default function CrmTasks() {
  const [tasks, setTasks] = useState<CrmTask[]>([]);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', dueDate: '', assignedTo: '', priority: 'medium' as CrmTaskPriority, contactId: '' });

  const load = useCallback(async () => {
    const [tasksResult, contactsResult] = await Promise.all([api.crmTasks(), api.crmContacts()]);
    setTasks(tasksResult.tasks);
    setContacts(contactsResult.contacts);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const contactName = (id: string | null) => (id ? contacts.find((c) => c.id === id)?.businessName : null);

  async function handleCreate() {
    if (!form.title.trim()) return;
    await api.createCrmTask({
      title: form.title,
      dueDate: form.dueDate || null,
      assignedTo: form.assignedTo || null,
      priority: form.priority,
      contactId: form.contactId || null,
    });
    setForm({ title: '', dueDate: '', assignedTo: '', priority: 'medium', contactId: '' });
    setShowForm(false);
    await load();
  }

  async function handleStatusChange(task: CrmTask, status: CrmTaskStatus) {
    await api.updateCrmTask(task.id, { status });
    await load();
  }

  if (loading) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Tasks</h1>
        <Button size="md" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : '+ Add task'}
        </Button>
      </div>

      {showForm && (
        <div className="mt-4 grid gap-3 rounded-2xl border border-ink-100 bg-white p-6 shadow-card sm:grid-cols-2">
          <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          <input placeholder="Assigned to" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm" />
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as CrmTaskPriority })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })} className="rounded-lg border border-ink-200 px-3 py-2 text-sm sm:col-span-2">
            <option value="">No contact</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.businessName}
              </option>
            ))}
          </select>
          <Button size="md" className="sm:col-span-2" onClick={handleCreate}>
            Create task
          </Button>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => (
          <div key={col.key} className="rounded-2xl border border-ink-100 bg-white shadow-card">
            <div className="border-b border-ink-100 px-4 py-3">
              <p className="text-sm font-semibold text-ink-900">{col.label}</p>
            </div>
            <div className="space-y-2 p-3">
              {tasks
                .filter((t) => t.status === col.key)
                .map((task) => (
                  <div key={task.id} className="rounded-xl border border-ink-100 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-ink-900">{task.title}</p>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${PRIORITY_CLASSES[task.priority]}`}>{task.priority}</span>
                    </div>
                    {contactName(task.contactId) && (
                      <Link to={`/tenant/crm/contacts/${task.contactId}`} className="mt-1 block text-xs text-ink-400 hover:text-brand-600">
                        {contactName(task.contactId)}
                      </Link>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-ink-500">{formatDate(task.dueDate)}</span>
                      <select value={task.status} onChange={(e) => handleStatusChange(task, e.target.value as CrmTaskStatus)} className="rounded border border-ink-200 px-1.5 py-1 text-xs">
                        {COLUMNS.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              {tasks.filter((t) => t.status === col.key).length === 0 && <p className="px-1 py-4 text-center text-xs text-ink-400">Nothing here.</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
