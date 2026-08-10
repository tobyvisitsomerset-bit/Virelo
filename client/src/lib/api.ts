const BASE = '/api';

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
