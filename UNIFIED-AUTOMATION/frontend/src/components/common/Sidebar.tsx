import {
  BankOutlined,
  AppstoreAddOutlined,
  AuditOutlined,
  CodeOutlined,
  DashboardOutlined,
  KeyOutlined,
  LineChartOutlined,
  FileTextOutlined,
  ToolOutlined,
  ProfileOutlined,
  SettingOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  CheckCircleOutlined,
  UnorderedListOutlined,
  UserOutlined,
  ThunderboltOutlined,
  CreditCardOutlined,
} from "@ant-design/icons";
import { Badge, Grid, Layout, Menu, Space, Typography, type MenuProps } from "antd";
import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useGetPendingCountsQuery } from "../../services/approvalService";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { setSidebarCollapsed } from "../../store/slices/uiSlice";
import { ROUTES } from "../../utils/constants";

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const { isAdmin, user } = useAuth();
  const { data: pendingData } = useGetPendingCountsQuery(undefined, {
    pollingInterval: 10000,
    skip: !user,
  });
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const effectiveCollapsed = isMobile ? collapsed : collapsed && !hoverExpanded;

  const items: MenuProps["items"] = useMemo(() => {
    const base: MenuProps["items"] = [
      { type: "group", label: "Overview", children: [
      { key: ROUTES.dashboard, icon: <DashboardOutlined />, label: "Dashboard" },
      { key: ROUTES.analytics, icon: <LineChartOutlined />, label: "Analytics" },
      ] },
      { type: "group", label: "Build", children: [
      { key: ROUTES.templates, icon: <AppstoreAddOutlined />, label: "Templates" },
      { key: ROUTES.developer, icon: <CodeOutlined />, label: "Developer" },
      { key: ROUTES.tools, icon: <ToolOutlined />, label: "Tools" },
      { key: ROUTES.workflows, icon: <ProfileOutlined />, label: "Workflows" },
      { key: ROUTES.tasks, icon: <UnorderedListOutlined />, label: "Tasks" },
      ] },
      { type: "group", label: "Operate", children: [
      { key: ROUTES.reports, icon: <FileTextOutlined />, label: "Reports" },
      { key: ROUTES.credentials, icon: <SafetyCertificateOutlined />, label: "Credentials" },
      { key: ROUTES.auditLogs, icon: <AuditOutlined />, label: "Audit Logs" },
      { key: ROUTES.invites, icon: <TeamOutlined />, label: "Invites" },
      {
        key: ROUTES.approvals,
        icon: (
          <Badge count={isAdmin ? (pendingData?.data?.totalPending || 0) : (pendingData?.data?.pendingApprovals || 0)} size="small" offset={[6, 0]}>
            <CheckCircleOutlined />
          </Badge>
        ),
        label: "Approvals & Requests",
      },
      { key: ROUTES.billing, icon: <CreditCardOutlined />, label: "Billing & Plans" },
      { key: ROUTES.profile, icon: <UserOutlined />, label: "Profile" },
      ] },
    ];

    if (isAdmin) {
      base.push({
        key: "admin",
        icon: <TeamOutlined />,
        label: "Admin",
        children: [
          { key: ROUTES.adminUsers, label: "Users" },
          { key: ROUTES.adminApiKeys, icon: <KeyOutlined />, label: "API Keys" },
          { key: ROUTES.adminRoles, label: "Roles" },
          { key: ROUTES.adminOrganizations, icon: <BankOutlined />, label: "Companies" },
          { key: ROUTES.adminSettings, icon: <SettingOutlined />, label: "Settings" },
        ],
      });
    }

    return base;
  }, [isAdmin]);

  return (
    <Layout.Sider
      collapsible
      collapsed={effectiveCollapsed}
      onCollapse={(value) => dispatch(setSidebarCollapsed(value))}
      onMouseEnter={() => !isMobile && collapsed && setHoverExpanded(true)}
      onMouseLeave={() => !isMobile && setHoverExpanded(false)}
      width={260}
      collapsedWidth={isMobile ? 0 : 72}
      className={`app-sidebar ${isMobile ? "app-sidebar-mobile" : ""}`}
      theme="light"
      trigger={null}
    >
      <div className="sidebar-brand" aria-label="Unified Automation">
        {effectiveCollapsed ? (
          <Typography.Text strong>UA</Typography.Text>
        ) : (
          <Space className="sidebar-brand-lockup" size={12}>
            <span className="sidebar-brand-mark">
              <ThunderboltOutlined />
            </span>
            <span className="sidebar-brand-text">
              <Typography.Text strong>Unified</Typography.Text>
              <Typography.Text>Automation</Typography.Text>
            </span>
          </Space>
        )}
      </div>
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={items}
        onClick={(event) => {
          navigate(event.key);
          if (isMobile) {
            dispatch(setSidebarCollapsed(true));
          }
        }}
        inlineCollapsed={effectiveCollapsed}
        className="sidebar-menu"
      />
      {!effectiveCollapsed && (
        <div className="sidebar-workspace-card">
          <Typography.Text className="sidebar-card-kicker">Workspace</Typography.Text>
          <Typography.Text strong className="sidebar-card-title">
            {user?.organizationName || "Unified Automation"}
          </Typography.Text>
          <div className="sidebar-card-status">
            <span />
            Live systems online
          </div>
        </div>
      )}
    </Layout.Sider>
  );
}
