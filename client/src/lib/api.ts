const BASE = '/api';

// Filters objects commonly have undefined entries (unset filters) —
// URLSearchParams would stringify those as the literal "undefined", so
// this drops them first.
function toQueryString(params: Record<string, string | undefined>): string {
  const entries = Object.entries(params).filter((entry): entry is [string, string] => entry[1] !== undefined);
  return new URLSearchParams(entries).toString();
}

async function request<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();
  return res.text() as unknown as T;
}

export type UserRole = 'platform_owner' | 'tenant_admin' | 'tenant_user';
export type UserStatus = 'invited' | 'active' | 'suspended';

export type AuthUser = {
  id: string;
  tenantId: string | null;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AccessRequestInput = {
  companyName: string;
  contactName: string;
  email: string;
  website?: string;
  phone?: string;
  industry?: string;
  employeeCount?: string;
  reason?: string;
};

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export type AccessRequest = {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  website: string | null;
  phone: string | null;
  industry: string | null;
  employeeCount: string | null;
  reason: string | null;
  status: RequestStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdTenantId: string | null;
  createdAt: string;
};

export type TenantStatus = 'pending_setup' | 'active' | 'suspended';

export type Tenant = {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  industry: string | null;
  website: string | null;
  employeeCount: string | null;
  accessRequestId: string | null;
  suspendedAt: string | null;
  suspendedReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InvitationPreview = {
  email: string;
  name: string | null;
  role: UserRole;
  tenantName: string;
};

export type SupportSession = {
  id: string;
  tenantId: string;
  reason: string;
  status: 'active' | 'ended';
  startedAt: string;
  endedAt: string | null;
};

export type ActiveSupportSession = { id: string; tenantId: string; tenantName: string; reason: string };

export type SupportSessionListItem = SupportSession & { tenantName: string; platformOwnerId: string; platformOwnerName: string };

export type ActivityLogEntry = {
  id: number;
  tenantId: string | null;
  actorUserId: string | null;
  actorRole: UserRole;
  supportSessionId: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
};

export type EmailLogEntry = {
  id: number;
  toEmail: string;
  subject: string;
  bodyText: string;
  templateKey: string | null;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  status: 'sent' | 'failed' | 'pending';
  sentAt: string | null;
  createdAt: string;
};

export const api = {
  authCheck: () =>
    request<{ authenticated: boolean; user: AuthUser | null; supportSession?: ActiveSupportSession | null }>('/public/auth/check'),
  login: (email: string, password: string) =>
    request<{ ok: true; user: AuthUser }>('/public/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ ok: true }>('/public/auth/logout', { method: 'POST' }),

  submitAccessRequest: (data: AccessRequestInput) =>
    request<{ ok: true }>('/public/request-access', { method: 'POST', body: JSON.stringify(data) }),

  verifyInvitation: (token: string) => request<{ invitation: InvitationPreview }>(`/public/invitations/${token}/verify`),
  acceptInvitation: (token: string, password: string) =>
    request<{ ok: true; user: AuthUser }>(`/public/invitations/${token}/accept`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  // --- Platform admin ----------------------------------------------------
  listAccessRequests: (status?: RequestStatus) =>
    request<{ requests: AccessRequest[] }>(`/platform/access-requests${status ? `?status=${status}` : ''}`),
  approveAccessRequest: (id: string) => request<{ ok: true; tenant: Tenant }>(`/platform/access-requests/${id}/approve`, { method: 'POST' }),
  rejectAccessRequest: (id: string, reason?: string) =>
    request<{ ok: true }>(`/platform/access-requests/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),

  listTenants: () => request<{ tenants: Tenant[] }>('/platform/tenants'),
  deleteTenant: (id: string) => request<{ ok: true }>(`/platform/tenants/${id}`, { method: 'DELETE' }),

  listEmails: () => request<{ emails: EmailLogEntry[] }>('/platform/emails'),

  listSubscriptionPlans: () => request<{ plans: SubscriptionPlan[] }>('/platform/subscription-plans'),
  assignPlan: (tenantId: string, planId: string) =>
    request<{ ok: true; subscription: TenantSubscription }>(`/platform/tenants/${tenantId}/subscription`, {
      method: 'POST',
      body: JSON.stringify({ planId }),
    }),

  listPlatformActivity: (limit = 50, offset = 0) =>
    request<{ logs: ActivityLogEntry[] }>(`/platform/activity-logs?limit=${limit}&offset=${offset}`),

  listSupportSessions: () => request<{ sessions: SupportSessionListItem[] }>('/platform/support-sessions'),
  platformSupportSessionActivity: (id: string) => request<{ activity: ActivityLogEntry[] }>(`/platform/support-sessions/${id}/activity`),
  enterSupportSession: (tenantId: string, reason: string) =>
    request<{ ok: true; session: SupportSession }>('/platform/support-sessions', {
      method: 'POST',
      body: JSON.stringify({ tenantId, reason }),
    }),
  endSupportSession: (id: string) => request<{ ok: true }>(`/platform/support-sessions/${id}/end`, { method: 'POST' }),

  // --- Tenant dashboard ---------------------------------------------------
  tenantOverview: () => request<{ tenant: Tenant; userCount: number }>('/tenant/overview'),
  tenantUsers: () => request<{ users: AuthUser[] }>('/tenant/users'),
  inviteTenantUser: (data: { email: string; name: string; role: UserRole }) =>
    request<{ ok: true }>('/tenant/users/invite', { method: 'POST', body: JSON.stringify(data) }),
  tenantSettings: () => request<{ tenant: Tenant }>('/tenant/settings'),
  updateTenantSettings: (data: { name?: string; industry?: string; website?: string; employeeCount?: string }) =>
    request<{ tenant: Tenant }>('/tenant/settings', { method: 'PUT', body: JSON.stringify(data) }),

  onboardingProgress: () => request<OnboardingResult>('/tenant/onboarding'),
  completeOnboardingStep: (step: OnboardingStep) =>
    request<OnboardingResult>(`/tenant/onboarding/${step}`, { method: 'PUT' }),

  tenantActivityLogs: (limit = 50, offset = 0) =>
    request<{ logs: ActivityLogEntry[] }>(`/tenant/activity-logs?limit=${limit}&offset=${offset}`),
  tenantSupportHistory: () => request<{ sessions: (SupportSession & { platformOwnerName: string })[] }>('/tenant/support-history'),
  tenantSupportSessionActivity: (sessionId: string) =>
    request<{ activity: ActivityLogEntry[] }>(`/tenant/support-history/${sessionId}/activity`),

  tenantIntegrations: () => request<{ integrations: IntegrationStatus[] }>('/tenant/integrations'),
  connectIntegration: (provider: string) => request<{ ok: true }>(`/tenant/integrations/${provider}/connect`, { method: 'POST' }),
  disconnectIntegration: (provider: string) => request<{ ok: true }>(`/tenant/integrations/${provider}/disconnect`, { method: 'POST' }),
  oauthStartUrl: (provider: string) => `/api/tenant/integrations/${provider}/oauth/start`,
  testIntegration: (provider: string) => request<{ ok: true; summary: unknown }>(`/tenant/integrations/${provider}/test`),

  tenantModules: () => request<{ modules: TenantModule[] }>('/tenant/modules'),
  toggleModule: (moduleId: string, enabled: boolean) =>
    request<{ ok: true }>(`/tenant/modules/${moduleId}/toggle`, { method: 'PUT', body: JSON.stringify({ enabled }) }),

  tenantBilling: () => request<{ subscription: TenantSubscription | null }>('/tenant/billing'),

  dashboardPreferences: () => request<{ hiddenWidgets: string[] }>('/tenant/dashboard-preferences'),
  updateDashboardPreferences: (hiddenWidgets: string[]) =>
    request<{ hiddenWidgets: string[] }>('/tenant/dashboard-preferences', { method: 'PUT', body: JSON.stringify({ hiddenWidgets }) }),

  // --- CRM ------------------------------------------------------------
  crmTiers: () => request<{ tiers: CrmTier[] }>('/tenant/crm/tiers'),
  createCrmTier: (data: CrmTierInput) => request<{ tier: CrmTier }>('/tenant/crm/tiers', { method: 'POST', body: JSON.stringify(data) }),
  updateCrmTier: (id: string, data: Partial<CrmTierInput>) =>
    request<{ tier: CrmTier }>(`/tenant/crm/tiers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCrmTier: (id: string) => request<{ ok: true }>(`/tenant/crm/tiers/${id}`, { method: 'DELETE' }),

  crmContacts: (filters: CrmContactFilters = {}) => request<{ contacts: CrmContact[] }>(`/tenant/crm/contacts?${toQueryString(filters)}`),
  crmContact: (id: string) => request<{ contact: CrmContactDetail }>(`/tenant/crm/contacts/${id}`),
  createCrmContact: (data: CrmContactInput) => request<{ contact: CrmContact }>('/tenant/crm/contacts', { method: 'POST', body: JSON.stringify(data) }),
  updateCrmContact: (id: string, data: Partial<CrmContactInput>) =>
    request<{ contact: CrmContact }>(`/tenant/crm/contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCrmContact: (id: string) => request<{ ok: true }>(`/tenant/crm/contacts/${id}`, { method: 'DELETE' }),
  createCrmActivity: (contactId: string, data: CrmActivityInput) =>
    request<{ activity: CrmActivity }>(`/tenant/crm/contacts/${contactId}/activities`, { method: 'POST', body: JSON.stringify(data) }),
  deleteCrmActivity: (contactId: string, activityId: string) =>
    request<{ ok: true }>(`/tenant/crm/contacts/${contactId}/activities/${activityId}`, { method: 'DELETE' }),

  crmTasks: (filters: CrmTaskFilters = {}) => request<{ tasks: CrmTask[] }>(`/tenant/crm/tasks?${toQueryString(filters)}`),
  createCrmTask: (data: CrmTaskInput) => request<{ task: CrmTask }>('/tenant/crm/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateCrmTask: (id: string, data: Partial<CrmTaskInput>) =>
    request<{ task: CrmTask }>(`/tenant/crm/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCrmTask: (id: string) => request<{ ok: true }>(`/tenant/crm/tasks/${id}`, { method: 'DELETE' }),

  crmInvoices: (filters: { status?: string; contactId?: string } = {}) =>
    request<{ invoices: CrmInvoice[] }>(`/tenant/crm/invoices?${toQueryString(filters)}`),
  crmInvoice: (id: string) => request<{ invoice: CrmInvoiceDetail }>(`/tenant/crm/invoices/${id}`),
  createCrmInvoice: (data: CrmInvoiceInput) => request<{ invoice: CrmInvoice }>('/tenant/crm/invoices', { method: 'POST', body: JSON.stringify(data) }),
  updateCrmInvoice: (id: string, data: Partial<CrmInvoiceInput> & { status?: CrmInvoice['status'] }) =>
    request<{ invoice: CrmInvoice }>(`/tenant/crm/invoices/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCrmInvoice: (id: string) => request<{ ok: true }>(`/tenant/crm/invoices/${id}`, { method: 'DELETE' }),
  addCrmPayment: (invoiceId: string, data: { paymentDate: string; amountCents: number; note?: string }) =>
    request<{ invoice: CrmInvoiceDetail }>(`/tenant/crm/invoices/${invoiceId}/payments`, { method: 'POST', body: JSON.stringify(data) }),
  membershipFeePreview: (tierId: string) => request<{ description: string; unitPriceCents: number; vatRate: number }>(`/tenant/crm/invoices/membership-fee-preview/${tierId}`),
  crmInvoicePdfUrl: (id: string, mode: 'inline' | 'download' = 'inline') => `/api/tenant/crm/invoices/${id}/pdf${mode === 'download' ? '?mode=download' : ''}`,

  crmSettings: () => request<{ settings: CrmSettings }>('/tenant/crm/settings'),
  updateCrmSettings: (data: Partial<CrmSettings>) => request<{ settings: CrmSettings }>('/tenant/crm/settings', { method: 'PUT', body: JSON.stringify(data) }),

  crmDashboard: () => request<CrmDashboard>('/tenant/crm/dashboard'),
  crmXero: () => request<CrmXeroResult>('/tenant/crm/xero'),

  // --- Website Audits ---------------------------------------------------
  audits: (filters: { contactId?: string; websiteUrl?: string } = {}) =>
    request<{ audits: Audit[] }>(`/tenant/audits?${toQueryString(filters)}`),
  audit: (id: string) => request<{ audit: AuditDetail }>(`/tenant/audits/${id}`),
  runAudit: (data: { websiteUrl: string; label?: string; contactId?: string }) =>
    request<{ audit: AuditDetail }>('/tenant/audits', { method: 'POST', body: JSON.stringify(data) }),
  deleteAudit: (id: string) => request<{ ok: true }>(`/tenant/audits/${id}`, { method: 'DELETE' }),
  updateAuditIssueStatus: (auditId: string, issueId: string, status: AuditIssue['status']) =>
    request<{ issue: AuditIssue }>(`/tenant/audits/${auditId}/issues/${issueId}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  auditPdfUrl: (id: string, mode: 'inline' | 'download' = 'inline') => `/api/tenant/audits/${id}/pdf${mode === 'download' ? '?mode=download' : ''}`,

  // --- Reporting ----------------------------------------------------------
  reportingSummary: () => request<ReportingSummary>('/tenant/reporting'),

  // --- RED TEAM -------------------------------------------------------------
  redTeamStatus: () => request<{ enabled: boolean }>('/tenant/redteam/status'),
  runRedTeamReview: (data: { content: string; mode?: string; level?: number }) =>
    request<{ review: string; id: string }>('/tenant/redteam/review', { method: 'POST', body: JSON.stringify(data) }),
  redTeamHistory: () => request<{ reviews: RedTeamReviewSummary[] }>('/tenant/redteam/history'),
  redTeamReview: (id: string) => request<{ review: RedTeamReview }>(`/tenant/redteam/history/${id}`),
  deleteRedTeamReview: (id: string) => request<{ ok: true }>(`/tenant/redteam/history/${id}`, { method: 'DELETE' }),
};

export type SubscriptionPlan = {
  id: string;
  key: string;
  name: string;
  priceCents: number;
  billingPeriod: string;
  features: string[];
  isActive: boolean;
};

export type TenantSubscription = {
  id: string;
  status: 'trialing' | 'active' | 'past_due' | 'canceled';
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  trialEndsAt: string | null;
  plan: SubscriptionPlan;
};

export type IntegrationReadiness =
  | 'coming_soon'
  | 'requires_credentials'
  | 'requires_approval'
  | 'ready'
  | 'connected'
  | 'error'
  | 'expired';

export type NormalizedMetric = {
  key: 'audience' | 'traffic' | 'engagement' | 'commercial';
  label: string;
  sourceLabel: string;
  value: number;
  provider: string;
};

export type DetailRow = { primary: string; secondary: string; value: string };
export type DetailTable = { title: string; columns: [string, string, string]; rows: DetailRow[] };

export type IntegrationStatus = {
  provider: string;
  name: string;
  description: string;
  category: string;
  iconSlug?: string;
  oauthSupported: boolean;
  status: 'not_connected' | 'connected' | 'error' | 'disabled';
  accountLabel: string | null;
  connectedAt: string | null;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  lastMetrics: NormalizedMetric[] | null;
  lastDetailRows: DetailTable | null;
  readiness: IntegrationReadiness;
  requiredScopes: string[] | null;
  requiresProviderApproval: boolean;
};

export type TenantModule = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  icon: string | null;
  catalogStatus: 'planned' | 'available';
  enabled: boolean;
  enabledAt: string | null;
};

export type OnboardingStep = 'profile' | 'team' | 'integrations' | 'modules' | 'setup';

export type OnboardingProgress = {
  tenantId: string;
  profileCompletedAt: string | null;
  adminActivatedAt: string | null;
  teamInvitedAt: string | null;
  integrationsConnectedAt: string | null;
  modulesSelectedAt: string | null;
  setupCompletedAt: string | null;
  updatedAt: string;
};

export type OnboardingResult = {
  progress: OnboardingProgress;
  currentStep: OnboardingStep | 'adminActivated' | null;
  isComplete: boolean;
};

// --- CRM ---------------------------------------------------------------

export type CrmBillingPeriod = 'annual' | 'monthly' | 'one_off';

export type CrmTier = {
  id: string;
  tenantId: string;
  name: string;
  priceCents: number;
  billingPeriod: CrmBillingPeriod;
  vatExempt: boolean;
  benefits: string | null;
  active: boolean;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CrmTierInput = {
  name: string;
  priceCents?: number;
  billingPeriod?: CrmBillingPeriod;
  vatExempt?: boolean;
  benefits?: string | null;
  active?: boolean;
  isDefault?: boolean;
  sortOrder?: number;
};

export type CrmMembershipStatus = 'active' | 'pending' | 'expired' | 'cancelled';

export type CrmContact = {
  id: string;
  tenantId: string;
  businessName: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  businessType: string | null;
  tierId: string | null;
  membershipStatus: CrmMembershipStatus;
  renewalDate: string | null;
  joinDate: string | null;
  notes: string | null;
  tags: string | null;
  assignedTeamMember: string | null;
  socialFacebook: string | null;
  socialInstagram: string | null;
  socialTwitter: string | null;
  socialLinkedin: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CrmContactInput = Partial<Omit<CrmContact, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>> & { businessName: string };

export type CrmContactFilters = {
  search?: string;
  membershipStatus?: string;
  tierId?: string;
  renewalStatus?: 'overdue' | 'upcoming';
  renewalMonth?: string;
};

export type CrmActivityType = 'call' | 'email' | 'meeting' | 'note' | 'renewal_conversation' | 'invoice_follow_up' | 'general_update';

export type CrmActivity = {
  id: string;
  tenantId: string;
  contactId: string;
  type: CrmActivityType;
  activityDate: string;
  teamMember: string | null;
  notes: string | null;
  followUpDate: string | null;
  createdAt: string;
};

export type CrmActivityInput = {
  type: CrmActivityType;
  activityDate: string;
  teamMember?: string | null;
  notes?: string | null;
  followUpDate?: string | null;
};

export type CrmTaskStatus = 'to_do' | 'in_progress' | 'done';
export type CrmTaskPriority = 'low' | 'medium' | 'high';

export type CrmTask = {
  id: string;
  tenantId: string;
  contactId: string | null;
  title: string;
  dueDate: string | null;
  assignedTo: string | null;
  priority: CrmTaskPriority;
  status: CrmTaskStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  contactName?: string | null; // present on dashboard's upcomingTasks only
};

export type CrmTaskInput = {
  contactId?: string | null;
  title: string;
  dueDate?: string | null;
  assignedTo?: string | null;
  priority?: CrmTaskPriority;
  status?: CrmTaskStatus;
  notes?: string | null;
};

export type CrmTaskFilters = {
  status?: string;
  assignedTo?: string;
  contactId?: string;
  overdue?: 'true';
  upcoming?: 'true';
};

export type CrmContactDetail = CrmContact & { activities: CrmActivity[]; tasks: CrmTask[]; invoices: CrmInvoice[] };

export type CrmInvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export type CrmInvoiceItem = { id: string; invoiceId: string; description: string; quantity: string; unitPriceCents: number; vatRate: string; sortOrder: number };
export type CrmInvoiceItemInput = { description: string; quantity?: number; unitPriceCents: number; vatRate?: number; sortOrder?: number };

export type CrmInvoicePayment = { id: string; invoiceId: string; paymentDate: string; amountCents: number; note: string | null; createdAt: string };

export type CrmInvoice = {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  contactId: string;
  status: CrmInvoiceStatus;
  invoiceDate: string;
  dueDate: string | null;
  subtotalCents: number;
  vatCents: number;
  totalCents: number;
  paymentTerms: string | null;
  notes: string | null;
  poNumber: string | null;
  reference: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CrmInvoiceDetail = CrmInvoice & {
  items: CrmInvoiceItem[];
  payments: CrmInvoicePayment[];
  contact: CrmContact;
  amountPaidCents: number;
  amountDueCents: number;
};

export type CrmInvoiceInput = {
  contactId: string;
  invoiceDate: string;
  dueDate?: string | null;
  paymentTerms?: string | null;
  notes?: string | null;
  poNumber?: string | null;
  reference?: string | null;
  items: CrmInvoiceItemInput[];
};

export type CrmSettings = {
  tenantId: string;
  orgName: string | null;
  invoiceAddress: string | null;
  invoiceEmail: string | null;
  vatNumber: string | null;
  vatRatePercent: string;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  paymentTerms: string | null;
  bankDetails: string | null;
  defaultInvoiceNotes: string | null;
  brandColor: string | null;
  companyRegistrationNumber: string | null;
  updatedAt: string;
};

export type CrmDashboard = {
  contactCounts: Record<string, number>;
  pendingRenewalsCount: number;
  upcomingRenewals: CrmContact[];
  overdueTasksCount: number;
  upcomingTasks: CrmTask[];
  invoices: { outstandingCount: number; totalOutstandingCents: number; overdueCount: number };
};

export type CrmXeroResult =
  | { connected: false }
  | { connected: true; error: string }
  | {
      connected: true;
      tenantName: string | null;
      count: number;
      totalOutstandingCents: number;
      overdueCount: number;
      invoices: { id: string; number: string; contact: string; amountDueCents: number; totalCents: number; dueDate: string | null; status: string; overdue: boolean }[];
    };

// --- Website Audits ------------------------------------------------------

export type AuditStatus = 'running' | 'completed' | 'failed';

export type Audit = {
  id: string;
  tenantId: string;
  contactId: string | null;
  websiteUrl: string;
  label: string | null;
  status: AuditStatus;
  overallScore: number | null;
  technicalScore: number | null;
  metadataScore: number | null;
  contentScore: number | null;
  accessibilityScore: number | null;
  linkHealthScore: number | null;
  pagesCrawled: number;
  linksChecked: number;
  criticalIssueCount: number;
  warningIssueCount: number;
  passedCheckCount: number;
  brokenLinkCount: number;
  auditedBy: string | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type AuditCrawledPage = {
  id: string;
  auditId: string;
  pageUrl: string;
  statusCode: number | null;
  finalUrl: string | null;
  title: string | null;
  metaDescription: string | null;
  h1: string | null;
  h2Count: number;
  wordCount: number;
  imageCount: number;
  missingAltCount: number;
  internalLinksCount: number;
  externalLinksCount: number;
  redirectsCount: number;
  hasHttps: boolean;
  hasCanonical: boolean;
  hasViewport: boolean;
};

export type AuditIssue = {
  id: string;
  auditId: string;
  issueType: string;
  category: string;
  severity: 'critical' | 'warning' | 'minor';
  pageUrl: string | null;
  description: string;
  whyItMatters: string | null;
  recommendedFix: string | null;
  priority: string | null;
  difficulty: string | null;
  impact: string | null;
  status: 'open' | 'fixed' | 'ignored';
  createdAt: string;
};

export type AuditBrokenLink = {
  id: string;
  auditId: string;
  sourcePageUrl: string;
  brokenUrl: string;
  statusCode: number | null;
  linkType: 'internal' | 'external';
  recommendedFix: string | null;
};

export type AuditDetail = Audit & {
  pages: AuditCrawledPage[];
  issues: AuditIssue[];
  brokenLinks: AuditBrokenLink[];
  contact: CrmContact | null;
  auditedByName: string | null;
  previousAudits: { id: string; overallScore: number | null; status: AuditStatus; createdAt: string }[];
};

// --- Reporting -------------------------------------------------------------

export type ReportingSummary = {
  crm: {
    contactCounts: Record<string, number>;
    activeContacts: number;
    renewalsDueCount: number;
    outstandingInvoiceCount: number;
    totalOutstandingCents: number;
    overdueInvoiceCount: number;
  };
  audits: {
    siteCount: number;
    averageScore: number | null;
    sitesWithCriticalIssues: number;
    auditsLast30Days: number;
    scoreHistoryUrl: string | null;
    scoreHistory: { createdAt: string; overallScore: number | null }[];
  };
  integrations: {
    connectedCount: number;
    catalogCount: number;
    connected: { provider: string; name: string; iconSlug?: string; lastSyncedAt: string | null; lastMetrics: NormalizedMetric[] | null }[];
  };
};

// --- RED TEAM ----------------------------------------------------------

export type RedTeamReviewSummary = {
  id: string;
  content: string;
  mode: string | null;
  level: number;
  createdBy: string | null;
  createdAt: string;
};

export type RedTeamReview = RedTeamReviewSummary & { tenantId: string; review: string };
