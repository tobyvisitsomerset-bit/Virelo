import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout.tsx';
import { PlatformLayout } from './layouts/PlatformLayout.tsx';
import { TenantLayout } from './layouts/TenantLayout.tsx';
import { RouteGuard } from './layouts/RouteGuard.tsx';
import { RequireModule } from './layouts/RequireModule.tsx';
import Home from './pages/public/Home.tsx';
import Features from './pages/public/Features.tsx';
import Pricing from './pages/public/Pricing.tsx';
import About from './pages/public/About.tsx';
import Contact from './pages/public/Contact.tsx';
import Faq from './pages/public/Faq.tsx';
import RequestAccess from './pages/public/RequestAccess.tsx';
import Login from './pages/public/Login.tsx';
import InvitationAccept from './pages/public/InvitationAccept.tsx';
import NotFound from './pages/public/NotFound.tsx';
import AccessRequests from './pages/platform/AccessRequests.tsx';
import Tenants from './pages/platform/Tenants.tsx';
import PlatformSupportSessions from './pages/platform/SupportSessions.tsx';
import PlatformActivityLogs from './pages/platform/ActivityLogs.tsx';
import PlatformEmails from './pages/platform/Emails.tsx';
import Overview from './pages/tenant/Overview.tsx';
import UserManagement from './pages/tenant/UserManagement.tsx';
import BusinessSettings from './pages/tenant/BusinessSettings.tsx';
import Onboarding from './pages/tenant/Onboarding.tsx';
import TenantActivityLogs from './pages/tenant/ActivityLogs.tsx';
import SupportHistory from './pages/tenant/SupportHistory.tsx';
import Integrations from './pages/tenant/Integrations.tsx';
import IntegrationDetail from './pages/tenant/IntegrationDetail.tsx';
import ToolkitCategory from './pages/tenant/ToolkitCategory.tsx';
import Modules from './pages/tenant/Modules.tsx';
import Billing from './pages/tenant/Billing.tsx';
import CrmDashboard from './pages/crm/CrmDashboard.tsx';
import CrmContacts from './pages/crm/CrmContacts.tsx';
import CrmContactProfile from './pages/crm/CrmContactProfile.tsx';
import CrmInvoices from './pages/crm/CrmInvoices.tsx';
import CrmInvoiceForm from './pages/crm/CrmInvoiceForm.tsx';
import CrmInvoiceDetail from './pages/crm/CrmInvoiceDetail.tsx';
import CrmRenewals from './pages/crm/CrmRenewals.tsx';
import CrmTasks from './pages/crm/CrmTasks.tsx';
import CrmSettings from './pages/crm/CrmSettings.tsx';
import CrmXero from './pages/crm/CrmXero.tsx';
import AuditsDashboard from './pages/audits/AuditsDashboard.tsx';
import AuditRun from './pages/audits/AuditRun.tsx';
import AuditDetail from './pages/audits/AuditDetail.tsx';
import ReportingDashboard from './pages/reporting/ReportingDashboard.tsx';
import RedTeam from './pages/redteam/RedTeam.tsx';
import RedTeamHistory from './pages/redteam/RedTeamHistory.tsx';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="features" element={<Features />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="faq" element={<Faq />} />
        <Route path="request-access" element={<RequestAccess />} />
        <Route path="login" element={<Login />} />
        <Route path="invite/:token" element={<InvitationAccept />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route element={<RouteGuard allowedRoles={['platform_owner']} />}>
        <Route path="platform" element={<PlatformLayout />}>
          <Route index element={<Navigate to="access-requests" replace />} />
          <Route path="access-requests" element={<AccessRequests />} />
          <Route path="tenants" element={<Tenants />} />
          <Route path="support-sessions" element={<PlatformSupportSessions />} />
          <Route path="activity-logs" element={<PlatformActivityLogs />} />
          <Route path="emails" element={<PlatformEmails />} />
        </Route>
      </Route>

      <Route element={<RouteGuard allowedRoles={['tenant_admin', 'tenant_user']} />}>
        <Route path="tenant" element={<TenantLayout />}>
          <Route index element={<Overview />} />
          <Route path="onboarding" element={<Onboarding />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="integrations" element={<Integrations />} />
          <Route path="integrations/:provider" element={<IntegrationDetail />} />
          <Route path="toolkit/:category" element={<ToolkitCategory />} />
          <Route path="modules" element={<Modules />} />
          <Route path="activity-logs" element={<TenantActivityLogs />} />
          <Route path="support-history" element={<SupportHistory />} />
          <Route path="billing" element={<Billing />} />
          <Route element={<RouteGuard allowedRoles={['tenant_admin']} />}>
            <Route path="settings" element={<BusinessSettings />} />
          </Route>
          <Route path="crm" element={<RequireModule moduleKey="crm" />}>
            <Route index element={<CrmDashboard />} />
            <Route path="contacts" element={<CrmContacts />} />
            <Route path="contacts/:contactId" element={<CrmContactProfile />} />
            <Route path="invoices" element={<CrmInvoices />} />
            <Route path="invoices/new" element={<CrmInvoiceForm />} />
            <Route path="invoices/:invoiceId" element={<CrmInvoiceDetail />} />
            <Route path="invoices/:invoiceId/edit" element={<CrmInvoiceForm />} />
            <Route path="renewals" element={<CrmRenewals />} />
            <Route path="tasks" element={<CrmTasks />} />
            <Route path="settings" element={<CrmSettings />} />
            <Route path="xero" element={<CrmXero />} />
          </Route>
          <Route path="audits" element={<RequireModule moduleKey="website_audits" />}>
            <Route index element={<AuditsDashboard />} />
            <Route path="new" element={<AuditRun />} />
            <Route path=":auditId" element={<AuditDetail />} />
          </Route>
          <Route path="reporting" element={<RequireModule moduleKey="reporting" />}>
            <Route index element={<ReportingDashboard />} />
          </Route>
          <Route path="redteam" element={<RequireModule moduleKey="red_team" />}>
            <Route index element={<RedTeam />} />
            <Route path="history" element={<RedTeamHistory />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
