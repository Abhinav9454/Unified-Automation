import { Navigate, Route, Routes } from "react-router-dom";
import { lazy } from "react";
import { useAuth } from "../hooks/useAuth";
import { MainLayout } from "../components/layout/MainLayout";
import { ROUTES } from "../utils/constants";
import { PrivateRoute } from "./PrivateRoute";

import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import LandingPage from "../pages/public/LandingPage";

const ApiKeyManagement = lazy(() => import("../pages/admin/ApiKeyManagement"));
const Approvals = lazy(() => import("../pages/approvals/Approvals"));
const OrganizationManagement = lazy(() => import("../pages/admin/OrganizationManagement"));
const RoleManagement = lazy(() => import("../pages/admin/RoleManagement"));
const UserManagement = lazy(() => import("../pages/admin/UserManagement"));
const SystemSettings = lazy(() => import("../pages/admin/SystemSettings"));
const Analytics = lazy(() => import("../pages/dashboard/Analytics"));
const Dashboard = lazy(() => import("../pages/dashboard/Dashboard"));
const DeveloperConsole = lazy(() => import("../pages/developer/DeveloperConsole"));
const Billing = lazy(() => import("../pages/billing/Billing"));
const UserProfile = lazy(() => import("../pages/profile/UserProfile"));
const ReportBuilder = lazy(() => import("../pages/reports/ReportBuilder"));
const ScheduledReports = lazy(() => import("../pages/reports/ScheduledReports"));
const DeadLetterQueue = lazy(() => import("../pages/reports/DeadLetterQueue"));
const AuditLogs = lazy(() => import("../pages/security/AuditLogs"));
const Credentials = lazy(() => import("../pages/security/Credentials"));
const Invites = lazy(() => import("../pages/security/Invites"));
const TemplateGallery = lazy(() => import("../pages/templates/TemplateGallery"));
const TaskDetail = lazy(() => import("../pages/tasks/TaskDetail"));
const TaskList = lazy(() => import("../pages/tasks/TaskList"));
const TaskLogs = lazy(() => import("../pages/tasks/TaskLogs"));
const ToolsLibrary = lazy(() => import("../pages/tools/ToolsLibrary"));
const WorkflowDesigner = lazy(() => import("../pages/workflows/WorkflowDesigner"));
const WorkflowDetail = lazy(() => import("../pages/workflows/WorkflowDetail"));
const WorkflowExecution = lazy(() => import("../pages/workflows/WorkflowExecution"));
const WorkflowList = lazy(() => import("../pages/workflows/WorkflowList"));

export function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <>
      <Routes>
        <Route path={ROUTES.home} element={<LandingPage />} />
        <Route path={ROUTES.login} element={<Login />} />
        <Route path={ROUTES.register} element={<Register />} />
        <Route path={ROUTES.forgotPassword} element={<ForgotPassword />} />
        <Route path={ROUTES.resetPassword} element={<ResetPassword />} />

        <Route element={<PrivateRoute />}>
          <Route element={<MainLayout />}>
            <Route path={ROUTES.dashboard} element={<Dashboard />} />
            <Route path={ROUTES.analytics} element={<Analytics />} />
            <Route path={ROUTES.templates} element={<TemplateGallery />} />
            <Route path={ROUTES.developer} element={<DeveloperConsole />} />
            <Route path={ROUTES.tools} element={<ToolsLibrary />} />
            <Route path={ROUTES.workflows} element={<WorkflowList />} />
            <Route path={ROUTES.workflowNew} element={<WorkflowDesigner />} />
            <Route path="/workflows/:id/edit" element={<WorkflowDesigner />} />
            <Route path="/workflows/:id/execute" element={<WorkflowExecution />} />
            <Route path="/workflows/:id/executions" element={<WorkflowExecution />} />
            <Route path="/workflows/:id" element={<WorkflowDetail />} />
            <Route path={ROUTES.tasks} element={<TaskList />} />
            <Route path="/tasks/:id" element={<TaskDetail />} />
            <Route path="/workflows/:workflowId/logs" element={<TaskLogs />} />
            <Route path={ROUTES.reports} element={<ReportBuilder />} />
            <Route path="/reports/scheduled" element={<ScheduledReports />} />
            <Route path={ROUTES.dlq} element={<DeadLetterQueue />} />
            <Route path={ROUTES.credentials} element={<Credentials />} />
            <Route path={ROUTES.auditLogs} element={<AuditLogs />} />
            <Route path={ROUTES.invites} element={<Invites />} />
            <Route path={ROUTES.approvals} element={<Approvals />} />
            <Route path={ROUTES.profile} element={<UserProfile />} />
            <Route path={ROUTES.billing} element={<Billing />} />
          </Route>
        </Route>

        <Route element={<PrivateRoute roles={["ROLE_ADMIN"]} />}>
          <Route element={<MainLayout />}>
            <Route path={ROUTES.adminUsers} element={<UserManagement />} />
            <Route path={ROUTES.adminApiKeys} element={<ApiKeyManagement />} />
            <Route path={ROUTES.adminRoles} element={<RoleManagement />} />
            <Route path={ROUTES.adminSettings} element={<SystemSettings />} />
            <Route path={ROUTES.adminOrganizations} element={<OrganizationManagement />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to={isAuthenticated ? ROUTES.dashboard : ROUTES.home} replace />} />
      </Routes>
    </>
  );
}
