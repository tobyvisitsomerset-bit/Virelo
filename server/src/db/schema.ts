import { sql } from 'drizzle-orm';
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  numeric,
  date,
  jsonb,
  bigserial,
  timestamp,
  index,
  uniqueIndex,
  check,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const userRoleEnum = pgEnum('user_role', ['platform_owner', 'tenant_admin', 'tenant_user']);
export const userStatusEnum = pgEnum('user_status', ['invited', 'active', 'suspended']);
export const tenantStatusEnum = pgEnum('tenant_status', ['pending_setup', 'active', 'suspended']);
export const requestStatusEnum = pgEnum('request_status', ['pending', 'approved', 'rejected']);
export const invitationStatusEnum = pgEnum('invitation_status', ['pending', 'accepted', 'expired', 'revoked']);
export const supportSessionStatusEnum = pgEnum('support_session_status', ['active', 'ended']);
export const integrationStatusEnum = pgEnum('integration_status', ['not_connected', 'connected', 'error', 'disabled']);
export const syncStatusEnum = pgEnum('sync_status', ['success', 'error']);
export const emailStatusEnum = pgEnum('email_status', ['sent', 'failed', 'pending']);
export const moduleCatalogStatusEnum = pgEnum('module_catalog_status', ['planned', 'available']);
export const subscriptionStatusEnum = pgEnum('subscription_status', ['trialing', 'active', 'past_due', 'canceled']);
export const crmInvoiceStatusEnum = pgEnum('crm_invoice_status', ['draft', 'sent', 'paid', 'overdue', 'cancelled']);
export const crmBillingPeriodEnum = pgEnum('crm_billing_period', ['annual', 'monthly', 'one_off']);
export const crmTaskStatusEnum = pgEnum('crm_task_status', ['to_do', 'in_progress', 'done']);
export const crmTaskPriorityEnum = pgEnum('crm_task_priority', ['low', 'medium', 'high']);
export const crmMembershipStatusEnum = pgEnum('crm_membership_status', ['active', 'pending', 'expired', 'cancelled']);
export const crmActivityTypeEnum = pgEnum('crm_activity_type', [
  'call',
  'email',
  'meeting',
  'note',
  'renewal_conversation',
  'invoice_follow_up',
  'general_update',
]);
export const auditStatusEnum = pgEnum('audit_status', ['running', 'completed', 'failed']);
export const auditIssueSeverityEnum = pgEnum('audit_issue_severity', ['critical', 'warning', 'minor']);
export const auditIssueStatusEnum = pgEnum('audit_issue_status', ['open', 'fixed', 'ignored']);

// ---------------------------------------------------------------------------
// Core tenancy & identity
// ---------------------------------------------------------------------------

export const tenants = pgTable('tenants', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  status: tenantStatusEnum('status').notNull().default('pending_setup'),
  industry: text('industry'),
  website: text('website'),
  employeeCount: text('employee_count'),
  // Forward reference to access_requests (declared further down this file) —
  // the explicit AnyPgColumn return type is required by drizzle-orm to break
  // the circular type-inference between tenants <-> access_requests <-> users.
  accessRequestId: uuid('access_request_id').references((): AnyPgColumn => accessRequests.id, { onDelete: 'set null' }),
  suspendedAt: timestamp('suspended_at', { withTimezone: true }),
  suspendedReason: text('suspended_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // NULL only for platform_owner — see the CHECK constraint below.
    tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }),
    email: text('email').notNull().unique(),
    name: text('name').notNull(),
    // NULL until the user accepts their invitation and sets a password.
    passwordHash: text('password_hash'),
    role: userRoleEnum('role').notNull(),
    status: userStatusEnum('status').notNull().default('invited'),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_users_tenant').on(table.tenantId),
    check(
      'tenant_role_consistency',
      sql`(${table.role} = 'platform_owner' AND ${table.tenantId} IS NULL) OR (${table.role} IN ('tenant_admin', 'tenant_user') AND ${table.tenantId} IS NOT NULL)`
    ),
  ]
);

// ---------------------------------------------------------------------------
// Request-access review queue
// ---------------------------------------------------------------------------

export const accessRequests = pgTable(
  'access_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyName: text('company_name').notNull(),
    contactName: text('contact_name').notNull(),
    email: text('email').notNull(),
    website: text('website'),
    phone: text('phone'),
    industry: text('industry'),
    employeeCount: text('employee_count'),
    reason: text('reason'),
    status: requestStatusEnum('status').notNull().default('pending'),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    rejectionReason: text('rejection_reason'),
    createdTenantId: uuid('created_tenant_id').references(() => tenants.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_access_requests_status').on(table.status)]
);

// ---------------------------------------------------------------------------
// Invitations
// ---------------------------------------------------------------------------

export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    name: text('name'),
    role: userRoleEnum('role').notNull().default('tenant_user'),
    // sha256 of the raw token — the raw value is only ever in the invite
    // email/link and briefly in memory server-side, never persisted.
    tokenHash: text('token_hash').notNull().unique(),
    status: invitationStatusEnum('status').notNull().default('pending'),
    invitedBy: uuid('invited_by').references(() => users.id, { onDelete: 'set null' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_invitations_tenant').on(table.tenantId),
    uniqueIndex('idx_invitations_pending_email')
      .on(table.tenantId, table.email)
      .where(sql`${table.status} = 'pending'`),
  ]
);

// ---------------------------------------------------------------------------
// Support Mode
// ---------------------------------------------------------------------------

export const supportSessions = pgTable(
  'support_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    platformOwnerId: uuid('platform_owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    reason: text('reason').notNull(),
    status: supportSessionStatusEnum('status').notNull().default('active'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_support_sessions_tenant').on(table.tenantId),
    uniqueIndex('idx_support_sessions_one_active_per_owner')
      .on(table.platformOwnerId)
      .where(sql`${table.status} = 'active'`),
  ]
);

// ---------------------------------------------------------------------------
// Activity log — single audit trail for both normal and Support Mode actions
// (support_session_id is a nullable FK rather than a separate
// support_session_actions table, so no write path can "forget" which table
// to log to — see plan §3/§6).
// ---------------------------------------------------------------------------

export const activityLogs = pgTable(
  'activity_logs',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    tenantId: uuid('tenant_id').references(() => tenants.id, { onDelete: 'cascade' }),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    actorRole: userRoleEnum('actor_role').notNull(),
    supportSessionId: uuid('support_session_id').references(() => supportSessions.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type'),
    entityId: text('entity_id'),
    metadata: jsonb('metadata').notNull().default({}),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_activity_logs_tenant_created').on(table.tenantId, table.createdAt),
    index('idx_activity_logs_support_session').on(table.supportSessionId),
  ]
);

// ---------------------------------------------------------------------------
// Integrations framework — OAuth-based, per-tenant. Customers never see or
// enter a credential: they click Connect, authorize on the provider's own
// consent screen, and we store the resulting tokens here, scoped to their
// tenant. accessToken/refreshToken are encrypted at rest (AES-256-GCM, see
// utils/tokenEncryption.ts) — this table holds live credentials that grant
// access to a customer's real external accounts, not just app settings.
// ---------------------------------------------------------------------------

export const integrations = pgTable(
  'integrations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    status: integrationStatusEnum('status').notNull().default('not_connected'),
    settings: jsonb('settings').notNull().default({}),
    // Encrypted (see utils/tokenEncryption.ts) — never returned to the
    // client, never logged. NULL for providers not yet OAuth-connected.
    accessTokenEncrypted: text('access_token_encrypted'),
    refreshTokenEncrypted: text('refresh_token_encrypted'),
    tokenExpiresAt: timestamp('token_expires_at', { withTimezone: true }),
    scopes: text('scopes'),
    // Human-identifiable label for what got connected (e.g. the Google
    // account email) — shown in the UI so an admin can tell which account
    // is linked without us ever displaying the token itself.
    providerAccountLabel: text('provider_account_label'),
    connectedBy: uuid('connected_by').references(() => users.id, { onDelete: 'set null' }),
    connectedAt: timestamp('connected_at', { withTimezone: true }),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
    // Sync Engine foundation (see integrations/sync.ts) — records the
    // outcome of the most recent sync attempt so the UI can show "last
    // synced 2h ago" vs. "sync failed: <reason>" without a separate log
    // table. A full history belongs in activity_logs (action:
    // 'integration.sync_failed' etc.), not duplicated here.
    lastSyncStatus: syncStatusEnum('last_sync_status'),
    lastSyncError: text('last_sync_error'),
    // Most recent successful sync's normalized metrics (see
    // integrations/metrics.ts's NormalizedMetric[]) — a single latest
    // snapshot, not a history table (no retention/aggregation strategy
    // built yet, see integrations/README.md). NULL until a provider with
    // a real DATA_SYNC_HANDLERS entry (GA4, Facebook) has synced at least
    // once. Left untouched on a failed sync, so the UI can keep showing
    // the last known-good numbers rather than blanking out.
    lastMetrics: jsonb('last_metrics'),
    // Same "single latest snapshot" pattern as lastMetrics, but for a small
    // detail table (top posts, recent campaigns) instead of scalar
    // numbers — see integrations/metrics.ts's DetailTable.
    lastDetailRows: jsonb('last_detail_rows'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('idx_integrations_tenant_provider').on(table.tenantId, table.provider)]
);

// ---------------------------------------------------------------------------
// Modules framework (foundation only — catalog + per-tenant assignment)
// ---------------------------------------------------------------------------

export const modules = pgTable('modules', {
  id: uuid('id').primaryKey().defaultRandom(),
  key: text('key').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  icon: text('icon'),
  status: moduleCatalogStatusEnum('status').notNull().default('planned'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const tenantModules = pgTable(
  'tenant_modules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    moduleId: uuid('module_id')
      .notNull()
      .references(() => modules.id, { onDelete: 'cascade' }),
    enabled: boolean('enabled').notNull().default(false),
    enabledAt: timestamp('enabled_at', { withTimezone: true }),
    enabledBy: uuid('enabled_by').references(() => users.id, { onDelete: 'set null' }),
    settings: jsonb('settings').notNull().default({}),
  },
  (table) => [uniqueIndex('idx_tenant_modules_tenant_module').on(table.tenantId, table.moduleId)]
);

// ---------------------------------------------------------------------------
// Dashboard preferences — per-user Overview customization (which widgets a
// given user has hidden). One row per user, not per tenant, so teammates on
// the same tenant can each tailor their own view. Stored as a hidden-set
// (not a full widget list with a visible flag) so new widgets — e.g. a
// newly connected integration — default to visible without needing a
// backfill.
// ---------------------------------------------------------------------------

export const dashboardPreferences = pgTable('dashboard_preferences', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id')
    .notNull()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  hiddenWidgets: jsonb('hidden_widgets').notNull().default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Subscription plans (placeholder billing)
// ---------------------------------------------------------------------------

export const subscriptionPlans = pgTable('subscription_plans', {
  id: uuid('id').primaryKey().defaultRandom(),
  key: text('key').notNull().unique(),
  name: text('name').notNull(),
  priceCents: integer('price_cents').notNull().default(0),
  billingPeriod: text('billing_period').notNull().default('monthly'),
  features: jsonb('features').notNull().default([]),
  isActive: boolean('is_active').notNull().default(true),
});

export const tenantSubscriptions = pgTable('tenant_subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id')
    .notNull()
    .unique()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  planId: uuid('plan_id')
    .notNull()
    .references(() => subscriptionPlans.id),
  status: subscriptionStatusEnum('status').notNull().default('trialing'),
  currentPeriodStart: timestamp('current_period_start', { withTimezone: true }),
  currentPeriodEnd: timestamp('current_period_end', { withTimezone: true }),
  trialEndsAt: timestamp('trial_ends_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Onboarding progress — one row per tenant, flat nullable step timestamps
// (see plan §7 for why this beats a normalized steps table here).
// ---------------------------------------------------------------------------

export const onboardingProgress = pgTable('onboarding_progress', {
  tenantId: uuid('tenant_id')
    .primaryKey()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  profileCompletedAt: timestamp('profile_completed_at', { withTimezone: true }),
  adminActivatedAt: timestamp('admin_activated_at', { withTimezone: true }),
  teamInvitedAt: timestamp('team_invited_at', { withTimezone: true }),
  integrationsConnectedAt: timestamp('integrations_connected_at', { withTimezone: true }),
  modulesSelectedAt: timestamp('modules_selected_at', { withTimezone: true }),
  setupCompletedAt: timestamp('setup_completed_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// EmailService persistence stub
// ---------------------------------------------------------------------------

export const emails = pgTable('emails', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  toEmail: text('to_email').notNull(),
  subject: text('subject').notNull(),
  bodyText: text('body_text').notNull(),
  templateKey: text('template_key'),
  relatedEntityType: text('related_entity_type'),
  relatedEntityId: text('related_entity_id'),
  status: emailStatusEnum('status').notNull().default('pending'),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Platform settings (key/value) — holds the generated session-signing secret
// ---------------------------------------------------------------------------

export const platformSettings = pgTable('platform_settings', {
  key: text('key').primaryKey(),
  value: text('value'),
});

// ---------------------------------------------------------------------------
// CRM module — contacts, membership tiers, invoicing, renewals, tasks.
// Ported from the single-tenant Visit Somerset Digital Toolkit's proven
// Membership CRM, made properly multi-tenant (every top-level table scoped
// by its own tenantId, not just inferred via a join — same defense-in-depth
// convention as the rest of this file). Money is stored as integer cents
// rather than the Toolkit's SQLite REAL columns, to avoid float rounding in
// invoice totals. Invoice items/payments don't carry their own tenantId —
// they're only ever queried through their parent invoice, which is itself
// tenant-checked, and cascade-delete with it.
// ---------------------------------------------------------------------------

export const crmTiers = pgTable(
  'crm_tiers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    priceCents: integer('price_cents').notNull().default(0),
    billingPeriod: crmBillingPeriodEnum('billing_period').notNull().default('annual'),
    vatExempt: boolean('vat_exempt').notNull().default(false),
    benefits: text('benefits'),
    active: boolean('active').notNull().default(true),
    isDefault: boolean('is_default').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('idx_crm_tiers_tenant_name').on(table.tenantId, table.name)]
);

export const crmContacts = pgTable(
  'crm_contacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    businessName: text('business_name').notNull(),
    contactName: text('contact_name'),
    email: text('email'),
    phone: text('phone'),
    website: text('website'),
    address: text('address'),
    businessType: text('business_type'),
    tierId: uuid('tier_id').references(() => crmTiers.id, { onDelete: 'set null' }),
    membershipStatus: crmMembershipStatusEnum('membership_status').notNull().default('pending'),
    renewalDate: date('renewal_date', { mode: 'string' }),
    joinDate: date('join_date', { mode: 'string' }),
    notes: text('notes'),
    tags: text('tags'),
    assignedTeamMember: text('assigned_team_member'),
    socialFacebook: text('social_facebook'),
    socialInstagram: text('social_instagram'),
    socialTwitter: text('social_twitter'),
    socialLinkedin: text('social_linkedin'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_crm_contacts_tenant_status').on(table.tenantId, table.membershipStatus),
    index('idx_crm_contacts_tenant_tier').on(table.tenantId, table.tierId),
  ]
);

export const crmActivities = pgTable(
  'crm_activities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    contactId: uuid('contact_id')
      .notNull()
      .references(() => crmContacts.id, { onDelete: 'cascade' }),
    type: crmActivityTypeEnum('type').notNull(),
    activityDate: date('activity_date', { mode: 'string' }).notNull(),
    teamMember: text('team_member'),
    notes: text('notes'),
    followUpDate: date('follow_up_date', { mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_crm_activities_contact').on(table.contactId)]
);

export const crmTasks = pgTable(
  'crm_tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    // Nullable — a task doesn't have to be attached to a contact.
    contactId: uuid('contact_id').references(() => crmContacts.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    dueDate: date('due_date', { mode: 'string' }),
    assignedTo: text('assigned_to'),
    priority: crmTaskPriorityEnum('priority').notNull().default('medium'),
    status: crmTaskStatusEnum('status').notNull().default('to_do'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('idx_crm_tasks_tenant_status').on(table.tenantId, table.status),
    index('idx_crm_tasks_contact').on(table.contactId),
  ]
);

export const crmInvoices = pgTable(
  'crm_invoices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    invoiceNumber: text('invoice_number').notNull(),
    contactId: uuid('contact_id')
      .notNull()
      .references(() => crmContacts.id, { onDelete: 'cascade' }),
    status: crmInvoiceStatusEnum('status').notNull().default('draft'),
    invoiceDate: date('invoice_date', { mode: 'string' }).notNull(),
    dueDate: date('due_date', { mode: 'string' }),
    subtotalCents: integer('subtotal_cents').notNull().default(0),
    vatCents: integer('vat_cents').notNull().default(0),
    totalCents: integer('total_cents').notNull().default(0),
    paymentTerms: text('payment_terms'),
    notes: text('notes'),
    poNumber: text('po_number'),
    reference: text('reference'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('idx_crm_invoices_tenant_number').on(table.tenantId, table.invoiceNumber),
    index('idx_crm_invoices_tenant_status').on(table.tenantId, table.status),
    index('idx_crm_invoices_contact').on(table.contactId),
  ]
);

export const crmInvoiceItems = pgTable(
  'crm_invoice_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => crmInvoices.id, { onDelete: 'cascade' }),
    description: text('description').notNull(),
    quantity: numeric('quantity', { precision: 10, scale: 2 }).notNull().default('1'),
    unitPriceCents: integer('unit_price_cents').notNull().default(0),
    vatRate: numeric('vat_rate', { precision: 5, scale: 2 }).notNull().default('20'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('idx_crm_invoice_items_invoice').on(table.invoiceId)]
);

export const crmInvoicePayments = pgTable(
  'crm_invoice_payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => crmInvoices.id, { onDelete: 'cascade' }),
    paymentDate: date('payment_date', { mode: 'string' }).notNull(),
    amountCents: integer('amount_cents').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_crm_invoice_payments_invoice').on(table.invoiceId)]
);

// One row per tenant (tenantId as PK, same singleton pattern as
// onboardingProgress) — org/invoice defaults used by the PDF generator and
// invoice-number sequencer.
export const crmSettings = pgTable('crm_settings', {
  tenantId: uuid('tenant_id')
    .primaryKey()
    .references(() => tenants.id, { onDelete: 'cascade' }),
  orgName: text('org_name'),
  invoiceAddress: text('invoice_address'),
  invoiceEmail: text('invoice_email'),
  vatNumber: text('vat_number'),
  vatRatePercent: numeric('vat_rate_percent', { precision: 5, scale: 2 }).notNull().default('20'),
  invoicePrefix: text('invoice_prefix').notNull().default('INV-'),
  nextInvoiceNumber: integer('next_invoice_number').notNull().default(1),
  paymentTerms: text('payment_terms'),
  bankDetails: text('bank_details'),
  defaultInvoiceNotes: text('default_invoice_notes'),
  brandColor: text('brand_color'),
  companyRegistrationNumber: text('company_registration_number'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Website Audits module — crawl a tenant's own site (or a CRM contact's, if
// linked), score it, list findings. Ported from the single-tenant Visit
// Somerset Digital Toolkit's audit engine, which turned out to already be
// fully generic (crawl mechanics, issue detection, scoring are pure
// functions of "a URL and its crawled pages" — the only thing that didn't
// port was one CSS-selector list scoped to VS's own CMS template, dropped
// entirely here). No performanceScore column — the Toolkit's own
// "Performance" category was provisioned for but never actually
// implemented anywhere, so it isn't ported as a fake always-100 category;
// the other 5 categories' weights are rescaled to 100% instead (see
// audits/scoring.ts).
// ---------------------------------------------------------------------------

export const websiteAudits = pgTable(
  'website_audits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    // Optional — lets an agency tie "this client's site health" to the
    // client's CRM contact, but an audit works standalone with just a URL
    // if CRM isn't installed or the tenant doesn't pick one.
    contactId: uuid('contact_id').references(() => crmContacts.id, { onDelete: 'set null' }),
    websiteUrl: text('website_url').notNull(),
    label: text('label'),
    status: auditStatusEnum('status').notNull().default('running'),
    overallScore: integer('overall_score'),
    technicalScore: integer('technical_score'),
    metadataScore: integer('metadata_score'),
    contentScore: integer('content_score'),
    accessibilityScore: integer('accessibility_score'),
    linkHealthScore: integer('link_health_score'),
    pagesCrawled: integer('pages_crawled').notNull().default(0),
    linksChecked: integer('links_checked').notNull().default(0),
    criticalIssueCount: integer('critical_issue_count').notNull().default(0),
    warningIssueCount: integer('warning_issue_count').notNull().default(0),
    passedCheckCount: integer('passed_check_count').notNull().default(0),
    brokenLinkCount: integer('broken_link_count').notNull().default(0),
    // The real logged-in account that triggered this run, for
    // accountability — captured server-side from the session, not
    // user-editable. Same pattern as integrations.connectedBy.
    auditedBy: uuid('audited_by').references(() => users.id, { onDelete: 'set null' }),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_website_audits_tenant_created').on(table.tenantId, table.createdAt),
    index('idx_website_audits_tenant_contact').on(table.tenantId, table.contactId),
    index('idx_website_audits_tenant_url').on(table.tenantId, table.websiteUrl),
  ]
);

export const auditCrawledPages = pgTable(
  'audit_crawled_pages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    auditId: uuid('audit_id')
      .notNull()
      .references(() => websiteAudits.id, { onDelete: 'cascade' }),
    pageUrl: text('page_url').notNull(),
    statusCode: integer('status_code'),
    finalUrl: text('final_url'),
    title: text('title'),
    metaDescription: text('meta_description'),
    h1: text('h1'),
    h2Count: integer('h2_count').notNull().default(0),
    wordCount: integer('word_count').notNull().default(0),
    imageCount: integer('image_count').notNull().default(0),
    missingAltCount: integer('missing_alt_count').notNull().default(0),
    internalLinksCount: integer('internal_links_count').notNull().default(0),
    externalLinksCount: integer('external_links_count').notNull().default(0),
    redirectsCount: integer('redirects_count').notNull().default(0),
    hasHttps: boolean('has_https').notNull().default(false),
    hasCanonical: boolean('has_canonical').notNull().default(false),
    hasViewport: boolean('has_viewport').notNull().default(false),
  },
  (table) => [index('idx_audit_crawled_pages_audit').on(table.auditId)]
);

export const auditIssues = pgTable(
  'audit_issues',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    auditId: uuid('audit_id')
      .notNull()
      .references(() => websiteAudits.id, { onDelete: 'cascade' }),
    issueType: text('issue_type').notNull(),
    category: text('category').notNull(),
    severity: auditIssueSeverityEnum('severity').notNull(),
    pageUrl: text('page_url'),
    description: text('description').notNull(),
    whyItMatters: text('why_it_matters'),
    recommendedFix: text('recommended_fix'),
    priority: text('priority'),
    difficulty: text('difficulty'),
    impact: text('impact'),
    status: auditIssueStatusEnum('status').notNull().default('open'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_audit_issues_audit').on(table.auditId)]
);

export const auditBrokenLinks = pgTable(
  'audit_broken_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    auditId: uuid('audit_id')
      .notNull()
      .references(() => websiteAudits.id, { onDelete: 'cascade' }),
    sourcePageUrl: text('source_page_url').notNull(),
    brokenUrl: text('broken_url').notNull(),
    statusCode: integer('status_code'),
    linkType: text('link_type').notNull(),
    recommendedFix: text('recommended_fix'),
  },
  (table) => [index('idx_audit_broken_links_audit').on(table.auditId)]
);

// ---------------------------------------------------------------------------
// RED TEAM module — adversarial AI governance/critique reviews, ported from
// the Toolkit's proven implementation (same BASE_PROMPT/specialist-modes/
// challenge-levels framework, retrieved verbatim from the session where it
// was originally built and tested). `mode` is validated against a known
// list at the route layer rather than a DB enum, since it's really just a
// system-prompt selector, not a state machine.
// ---------------------------------------------------------------------------

export const redTeamReviews = pgTable(
  'red_team_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    mode: text('mode'),
    level: integer('level').notNull().default(3),
    review: text('review').notNull(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('idx_red_team_reviews_tenant_created').on(table.tenantId, table.createdAt)]
);
