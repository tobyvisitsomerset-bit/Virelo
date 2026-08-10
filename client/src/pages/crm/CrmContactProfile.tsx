import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type CrmActivityType, type CrmContactDetail, type CrmTier } from '../../lib/api.ts';
import { formatDate, formatMoney } from '../../lib/format.ts';
import { StatusBadge } from '../../components/StatusBadge.tsx';
import { Button } from '../../components/Button.tsx';

const MEMBERSHIP_STATUSES = ['active', 'pending', 'expired', 'cancelled'] as const;
const ACTIVITY_TYPES: CrmActivityType[] = ['call', 'email', 'meeting', 'note', 'renewal_conversation', 'invoice_follow_up', 'general_update'];

export default function CrmContactProfile() {
  const { contactId } = useParams<{ contactId: string }>();
  const navigate = useNavigate();
  const [contact, setContact] = useState<CrmContactDetail | null>(null);
  const [tiers, setTiers] = useState<CrmTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [activityForm, setActivityForm] = useState({ type: 'note' as CrmActivityType, activityDate: new Date().toISOString().slice(0, 10), notes: '' });
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', dueDate: '' });

  const load = useCallback(async () => {
    if (!contactId) return;
    const [contactResult, tiersResult] = await Promise.all([api.crmContact(contactId), api.crmTiers()]);
    setContact(contactResult.contact);
    setTiers(tiersResult.tiers);
    setLoading(false);
  }, [contactId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleFieldChange(field: string, value: string) {
    if (!contact) return;
    setContact({ ...contact, [field]: value } as CrmContactDetail);
  }

  async function handleSave() {
    if (!contact || !contactId) return;
    setSaving(true);
    try {
      await api.updateCrmContact(contactId, {
        businessName: contact.businessName,
        contactName: contact.contactName,
        email: contact.email,
        phone: contact.phone,
        website: contact.website,
        address: contact.address,
        tierId: contact.tierId,
        membershipStatus: contact.membershipStatus,
        renewalDate: contact.renewalDate,
        joinDate: contact.joinDate,
        assignedTeamMember: contact.assignedTeamMember,
        notes: contact.notes,
      });
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!contactId) return;
    await api.deleteCrmContact(contactId);
    navigate('/tenant/crm/contacts');
  }

  async function handleAddActivity() {
    if (!contactId || !activityForm.notes.trim()) return;
    await api.createCrmActivity(contactId, activityForm);
    setActivityForm({ type: 'note', activityDate: new Date().toISOString().slice(0, 10), notes: '' });
    setShowActivityForm(false);
    await load();
  }

  async function handleAddTask() {
    if (!contactId || !taskForm.title.trim()) return;
    await api.createCrmTask({ contactId, title: taskForm.title, dueDate: taskForm.dueDate || null });
    setTaskForm({ title: '', dueDate: '' });
    setShowTaskForm(false);
    await load();
  }

  if (loading || !contact) return <div className="p-8 text-ink-400">Loading…</div>;

  return (
    <div className="p-8">
      <Link to="/tenant/crm/contacts" className="text-xs font-medium text-brand-600 hover:text-brand-700">
        ← All contacts
      </Link>

      <div className="mt-2 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">{contact.businessName}</h1>
          <StatusBadge status={contact.membershipStatus} />
        </div>
        <button type="button" onClick={handleDelete} className="text-xs font-medium text-red-600 hover:text-red-700">
          Delete contact
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card lg:col-span-1">
          <p className="text-sm font-semibold text-ink-900">Details</p>
          <div className="mt-3 space-y-3">
            <Field label="Business name" value={contact.businessName} onChange={(v) => handleFieldChange('businessName', v)} />
            <Field label="Contact name" value={contact.contactName ?? ''} onChange={(v) => handleFieldChange('contactName', v)} />
            <Field label="Email" value={contact.email ?? ''} onChange={(v) => handleFieldChange('email', v)} />
            <Field label="Phone" value={contact.phone ?? ''} onChange={(v) => handleFieldChange('phone', v)} />
            <Field label="Website" value={contact.website ?? ''} onChange={(v) => handleFieldChange('website', v)} />
            <div>
              <label className="text-xs font-medium text-ink-500">Tier</label>
              <select
                value={contact.tierId ?? ''}
                onChange={(e) => handleFieldChange('tierId', e.target.value)}
                className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm"
              >
                <option value="">No tier</option>
                {tiers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-ink-500">Membership status</label>
              <select
                value={contact.membershipStatus}
                onChange={(e) => handleFieldChange('membershipStatus', e.target.value)}
                className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm"
              >
                {MEMBERSHIP_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <Field label="Renewal date" type="date" value={contact.renewalDate ?? ''} onChange={(v) => handleFieldChange('renewalDate', v)} />
            <Field label="Join date" type="date" value={contact.joinDate ?? ''} onChange={(v) => handleFieldChange('joinDate', v)} />
            <Field label="Assigned team member" value={contact.assignedTeamMember ?? ''} onChange={(v) => handleFieldChange('assignedTeamMember', v)} />
            <div>
              <label className="text-xs font-medium text-ink-500">Notes</label>
              <textarea
                value={contact.notes ?? ''}
                onChange={(e) => handleFieldChange('notes', e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <Button size="md" className="mt-4 w-full justify-center" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-ink-100 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <p className="text-sm font-semibold text-ink-900">Invoices</p>
              </div>
              <Link to={`/tenant/crm/invoices/new?contactId=${contact.id}`} className="text-xs font-medium text-brand-600 hover:text-brand-700">
                + New invoice
              </Link>
            </div>
            {contact.invoices.length === 0 ? (
              <p className="px-6 py-4 text-sm text-ink-400">No invoices yet.</p>
            ) : (
              <div className="divide-y divide-ink-100">
                {contact.invoices.map((inv) => (
                  <Link key={inv.id} to={`/tenant/crm/invoices/${inv.id}`} className="flex items-center justify-between px-6 py-3 hover:bg-ink-50">
                    <span className="text-sm text-ink-900">{inv.invoiceNumber}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-xs text-ink-500">{formatMoney(inv.totalCents)}</span>
                      <StatusBadge status={inv.status} />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
              <p className="text-sm font-semibold text-ink-900">Tasks</p>
              <button type="button" onClick={() => setShowTaskForm((s) => !s)} className="text-xs font-medium text-brand-600 hover:text-brand-700">
                {showTaskForm ? 'Cancel' : '+ Add task'}
              </button>
            </div>
            {showTaskForm && (
              <div className="flex gap-2 border-b border-ink-100 px-6 py-3">
                <input
                  placeholder="Task title"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="flex-1 rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <Button size="md" onClick={handleAddTask}>
                  Add
                </Button>
              </div>
            )}
            {contact.tasks.length === 0 ? (
              <p className="px-6 py-4 text-sm text-ink-400">No tasks yet.</p>
            ) : (
              <div className="divide-y divide-ink-100">
                {contact.tasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between px-6 py-3">
                    <span className="text-sm text-ink-900">{task.title}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-xs text-ink-500">{formatDate(task.dueDate)}</span>
                      <StatusBadge status={task.status} />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
              <p className="text-sm font-semibold text-ink-900">Activity</p>
              <button type="button" onClick={() => setShowActivityForm((s) => !s)} className="text-xs font-medium text-brand-600 hover:text-brand-700">
                {showActivityForm ? 'Cancel' : '+ Log activity'}
              </button>
            </div>
            {showActivityForm && (
              <div className="space-y-2 border-b border-ink-100 px-6 py-3">
                <div className="flex gap-2">
                  <select
                    value={activityForm.type}
                    onChange={(e) => setActivityForm({ ...activityForm, type: e.target.value as CrmActivityType })}
                    className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
                  >
                    {ACTIVITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={activityForm.activityDate}
                    onChange={(e) => setActivityForm({ ...activityForm, activityDate: e.target.value })}
                    className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  placeholder="Notes"
                  value={activityForm.notes}
                  onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm"
                />
                <Button size="md" onClick={handleAddActivity}>
                  Log activity
                </Button>
              </div>
            )}
            {contact.activities.length === 0 ? (
              <p className="px-6 py-4 text-sm text-ink-400">No activity logged yet.</p>
            ) : (
              <div className="divide-y divide-ink-100">
                {contact.activities.map((activity) => (
                  <div key={activity.id} className="px-6 py-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium capitalize text-ink-700">{activity.type.replace(/_/g, ' ')}</span>
                      <span className="text-xs text-ink-400">{formatDate(activity.activityDate)}</span>
                    </div>
                    {activity.notes && <p className="mt-1 text-sm text-ink-600">{activity.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <label className="text-xs font-medium text-ink-500">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm" />
    </div>
  );
}
