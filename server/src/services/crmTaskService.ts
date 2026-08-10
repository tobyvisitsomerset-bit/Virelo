import { and, asc, eq, isNotNull, lte, sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { crmTasks } from '../db/schema.js';

export type TaskFilters = {
  status?: string;
  assignedTo?: string;
  contactId?: string;
  overdue?: boolean; // status != done AND due_date < today
  upcoming?: boolean; // status != done AND due_date within next 14 days
};

export async function listTasks(tenantId: string, filters: TaskFilters = {}) {
  const conditions = [eq(crmTasks.tenantId, tenantId)];

  if (filters.status) conditions.push(eq(crmTasks.status, filters.status as (typeof crmTasks.$inferSelect)['status']));
  if (filters.assignedTo) conditions.push(eq(crmTasks.assignedTo, filters.assignedTo));
  if (filters.contactId) conditions.push(eq(crmTasks.contactId, filters.contactId));
  if (filters.overdue) {
    conditions.push(sql`${crmTasks.status} != 'done'`, isNotNull(crmTasks.dueDate), sql`${crmTasks.dueDate} < CURRENT_DATE`);
  } else if (filters.upcoming) {
    conditions.push(
      sql`${crmTasks.status} != 'done'`,
      isNotNull(crmTasks.dueDate),
      lte(crmTasks.dueDate, sql`CURRENT_DATE + INTERVAL '14 days'`)
    );
  }

  // Unset due dates sort last, matching the Toolkit's original behaviour.
  return db
    .select()
    .from(crmTasks)
    .where(and(...conditions))
    .orderBy(sql`${crmTasks.dueDate} IS NULL`, asc(crmTasks.dueDate));
}

export type TaskInput = {
  contactId?: string | null;
  title: string;
  dueDate?: string | null;
  assignedTo?: string | null;
  priority?: 'low' | 'medium' | 'high';
  status?: 'to_do' | 'in_progress' | 'done';
  notes?: string | null;
};

export async function createTask(tenantId: string, input: TaskInput) {
  const [row] = await db
    .insert(crmTasks)
    .values({ tenantId, ...input, updatedAt: new Date() })
    .returning();
  return row;
}

export async function updateTask(tenantId: string, taskId: string, input: Partial<TaskInput>) {
  const [row] = await db
    .update(crmTasks)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(crmTasks.tenantId, tenantId), eq(crmTasks.id, taskId)))
    .returning();
  return row ?? null;
}

export async function deleteTask(tenantId: string, taskId: string) {
  await db.delete(crmTasks).where(and(eq(crmTasks.tenantId, tenantId), eq(crmTasks.id, taskId)));
}
