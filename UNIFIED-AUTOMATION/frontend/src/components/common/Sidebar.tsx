import {
  BankOutlined,
  AppstoreAddOutlined,
  AuditOutlined,
  BellOutlined,
  BulbFilled,
  BulbOutlined,
  CodeOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  FileTextOutlined,
  KeyOutlined,
  LineChartOutlined,
  LogoutOutlined,
  ProfileOutlined,
  SearchOutlined,
  SettingOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  CheckCircleOutlined,
  ThunderboltFilled,
  ThunderboltOutlined,
  ToolOutlined,
  UnorderedListOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Avatar, Badge, Button, Dropdown, Grid, Layout, Menu, Space, Tag, Tooltip, Typography, type MenuProps } from "antd";
import { useCallback, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useGetPendingCountsQuery } from "../../services/approvalService";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { logout } from "../../store/slices/authSlice";
import { setSidebarCollapsed, setTheme } from "../../store/slices/uiSlice";
import { ROUTES } from "../../utils/constants";

const { Text } = Typography;

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const themeMode = useAppSelector((state) => state.ui.theme);
  const isDark = themeMode === "dark";
  const { isAdmin, user } = useAuth();

  const [isHovered, setIsHovered] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const enterTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMouseInsideRef = useRef(false);

  // Polling every 10s for real-time live connection to user requests
  const { data: pendingData } = useGetPendingCountsQuery(undefined, {
    pollingInterval: 10000,
    skip: !user,
  });

  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  const handleMouseEnter = useCallback(() => {
    if (isMobile) return;
    isMouseInsideRef.current = true;
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
    // Subtle hover-intent delay (140ms) so accidental pointer grazes do not abruptly flash open the sidebar
    if (!enterTimeoutRef.current) {
      enterTimeoutRef.current = setTimeout(() => {
        if (isMouseInsideRef.current) {
          setIsHovered(true);
        }
        enterTimeoutRef.current = null;
      }, 140);
    }
  }, [isMobile]);

  const handleMouseLeave = useCallback(() => {
    if (isMobile) return;
    isMouseInsideRef.current = false;
    if (enterTimeoutRef.current) {
      clearTimeout(enterTimeoutRef.current);
      enterTimeoutRef.current = null;
    }
    if (userMenuOpen || notifMenuOpen) return;
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
    }
    leaveTimeoutRef.current = setTimeout(() => {
      if (!isMouseInsideRef.current) {
        setIsHovered(false);
      }
      leaveTimeoutRef.current = null;
    }, 220);
  }, [isMobile, userMenuOpen, notifMenuOpen]);

  const handleUserMenuOpenChange = useCallback((open: boolean) => {
    setUserMenuOpen(open);
    if (!open && !isMouseInsideRef.current) {
      setIsHovered(false);
    }
  }, []);

  const handleNotifMenuOpenChange = useCallback((open: boolean) => {
    setNotifMenuOpen(open);
    if (!open && !isMouseInsideRef.current) {
      setIsHovered(false);
    }
  }, []);

  const isExpandedOnHover = !isMobile && (isHovered || userMenuOpen || notifMenuOpen);
  const effectiveCollapsed = isMobile ? collapsed : !isExpandedOnHover;

  const pendingCounts = pendingData?.data || { pendingApprovals: 0, pendingUsers: 0, totalPending: 0 };
  const hasPending = pendingCounts.totalPending > 0;

  // Navigation Items
  const items: MenuProps["items"] = useMemo(() => {
    const base: MenuProps["items"] = [
      {
        type: "group",
        label: "Overview",
        children: [
          { key: ROUTES.dashboard, icon: <DashboardOutlined />, label: "Dashboard" },
          { key: ROUTES.analytics, icon: <LineChartOutlined />, label: "Analytics" },
        ],
      },
      {
        type: "group",
        label: "Build",
        children: [
          { key: ROUTES.templates, icon: <AppstoreAddOutlined />, label: "Templates" },
          { key: ROUTES.developer, icon: <CodeOutlined />, label: "Developer" },
          { key: ROUTES.tools, icon: <ToolOutlined />, label: "Tools" },
          { key: ROUTES.workflows, icon: <ProfileOutlined />, label: "Workflows" },
          { key: ROUTES.tasks, icon: <UnorderedListOutlined />, label: "Tasks" },
        ],
      },
      {
        type: "group",
        label: "Operate",
        children: [
          { key: ROUTES.reports, icon: <FileTextOutlined />, label: "Reports" },
          { key: ROUTES.credentials, icon: <SafetyCertificateOutlined />, label: "Credentials" },
          { key: ROUTES.auditLogs, icon: <AuditOutlined />, label: "Audit Logs" },
          { key: ROUTES.invites, icon: <TeamOutlined />, label: "Invites" },
          {
            key: ROUTES.approvals,
            icon: (
              <Badge
                count={isAdmin ? pendingCounts.totalPending : pendingCounts.pendingApprovals}
                size="small"
                offset={[6, 0]}
              >
                <CheckCircleOutlined />
              </Badge>
            ),
            label: "Approvals & Requests",
          },
          { key: ROUTES.billing, icon: <CreditCardOutlined />, label: "Billing & Plans" },
          { key: ROUTES.profile, icon: <UserOutlined />, label: "Profile" },
        ],
      },
    ];

    if (isAdmin) {
      base.push({
        type: "group",
        label: "Administration",
        children: [
          { key: ROUTES.adminUsers, icon: <TeamOutlined />, label: "Users" },
          { key: ROUTES.adminApiKeys, icon: <KeyOutlined />, label: "API Keys" },
          { key: ROUTES.adminRoles, icon: <SafetyCertificateOutlined />, label: "Roles" },
          { key: ROUTES.adminOrganizations, icon: <BankOutlined />, label: "Companies" },
          { key: ROUTES.adminSettings, icon: <SettingOutlined />, label: "Settings" },
        ],
      });
    }

    return base;
  }, [isAdmin, pendingCounts]);

  // User Profile Dropdown Menu
  const userMenuItems: MenuProps["items"] = [
    {
      key: "user-info",
      label: (
        <div style={{ padding: "4px 0" }}>
          <Text strong style={{ display: "block" }}>
            {user?.firstName ? `${user.firstName} ${user.lastName || ""}` : user?.username}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {user?.email}
          </Text>
        </div>
      ),
      disabled: true,
    },
    { type: "divider" },
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "My Profile",
      onClick: () => navigate(ROUTES.profile),
    },
    {
      key: "billing",
      icon: <CreditCardOutlined />,
      label: "Billing & Plans",
      onClick: () => navigate(ROUTES.billing),
    },
    ...(isAdmin
      ? [
          {
            key: "approvals",
            icon: <CheckCircleOutlined />,
            label: `Review Queue ${hasPending ? `(${pendingCounts.totalPending})` : ""}`,
            onClick: () => navigate(ROUTES.approvals),
          },
          {
            key: "settings",
            icon: <SettingOutlined />,
            label: "System Settings",
            onClick: () => navigate(ROUTES.adminSettings),
          },
        ]
      : []),
    { type: "divider" },
    {
      key: "theme",
      icon: isDark ? <BulbFilled style={{ color: "#fbbf24" }} /> : <BulbOutlined />,
      label: isDark ? "Switch to Light Mode" : "Switch to Dark Mode",
      onClick: () => dispatch(setTheme(isDark ? "light" : "dark")),
    },
    { type: "divider" },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      danger: true,
      label: "Logout",
      onClick: () => dispatch(logout()),
    },
  ];

  // Notification Items Dropdown
  const notificationItems: MenuProps["items"] = useMemo(() => {
    if (!isAdmin) {
      return [
        {
          key: "status-ok",
          label: (
            <div style={{ padding: "8px 12px" }}>
              <Text strong style={{ display: "block", color: "#10b981" }}>
                Active & Connected
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                All systems normal. Your requests are monitored.
              </Text>
            </div>
          ),
          onClick: () => navigate(ROUTES.approvals),
        },
      ];
    }

    if (!hasPending) {
      return [
        {
          key: "no-pending",
          label: (
            <div style={{ padding: "8px 12px", minWidth: 220 }}>
              <Text strong style={{ display: "block", color: "#10b981" }}>
                No Pending Requests
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                All workflow executions and signups are verified.
              </Text>
            </div>
          ),
          onClick: () => navigate(ROUTES.approvals),
        },
      ];
    }

    return [
      {
        key: "header-title",
        label: (
          <div style={{ padding: "4px 8px" }}>
            <Text strong style={{ fontSize: 13 }}>
              Pending Admin Approvals ({pendingCounts.totalPending})
            </Text>
          </div>
        ),
        disabled: true,
      },
      { type: "divider" },
      ...(pendingCounts.pendingApprovals > 0
        ? [
            {
              key: "workflow-reqs",
              icon: <ThunderboltOutlined style={{ color: "#f59e0b" }} />,
              label: (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <span>Workflow Requests</span>
                  <Tag color="gold" style={{ margin: 0 }}>
                    {pendingCounts.pendingApprovals}
                  </Tag>
                </div>
              ),
              onClick: () => navigate(ROUTES.approvals),
            },
          ]
        : []),
      ...(pendingCounts.pendingUsers > 0
        ? [
            {
              key: "user-reqs",
              icon: <UserAddOutlined style={{ color: "#3b82f6" }} />,
              label: (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <span>User Registrations</span>
                  <Tag color="blue" style={{ margin: 0 }}>
                    {pendingCounts.pendingUsers}
                  </Tag>
                </div>
              ),
              onClick: () => navigate(`${ROUTES.approvals}?tab=users`),
            },
          ]
        : []),
      { type: "divider" },
      {
        key: "open-approvals",
        label: (
          <div style={{ textAlign: "center", color: "#6366f1", fontWeight: 600, padding: "2px 0" }}>
            Open Review & Approvals Center →
          </div>
        ),
        onClick: () => navigate(ROUTES.approvals),
      },
    ];
  }, [hasPending, isAdmin, navigate, pendingCounts]);

  const activeKey = useMemo(() => {
    const p = location.pathname;
    if (p === ROUTES.dashboard) return ROUTES.dashboard;
    if (p === ROUTES.analytics) return ROUTES.analytics;
    if (p === ROUTES.templates) return ROUTES.templates;
    if (p === ROUTES.developer) return ROUTES.developer;
    if (p === ROUTES.tools) return ROUTES.tools;
    if (p.startsWith("/workflows")) return ROUTES.workflows;
    if (p.startsWith("/tasks")) return ROUTES.tasks;
    if (p.startsWith("/reports")) return ROUTES.reports;
    if (p.startsWith("/credentials")) return ROUTES.credentials;
    if (p.startsWith("/audit-logs")) return ROUTES.auditLogs;
    if (p.startsWith("/invites")) return ROUTES.invites;
    if (p.startsWith("/approvals")) return ROUTES.approvals;
    if (p.startsWith("/billing")) return ROUTES.billing;
    if (p.startsWith("/profile")) return ROUTES.profile;
    if (p.startsWith("/admin/users")) return ROUTES.adminUsers;
    if (p.startsWith("/admin/api-keys")) return ROUTES.adminApiKeys;
    if (p.startsWith("/admin/roles")) return ROUTES.adminRoles;
    if (p.startsWith("/admin/organizations")) return ROUTES.adminOrganizations;
    if (p.startsWith("/admin/settings")) return ROUTES.adminSettings;
    return p;
  }, [location.pathname]);

  return (
    <Layout.Sider
      collapsible
      collapsed={effectiveCollapsed}
      onCollapse={(value) => dispatch(setSidebarCollapsed(value))}
      width={260}
      collapsedWidth={isMobile ? 0 : 72}
      className={`app-sidebar ${!effectiveCollapsed ? "app-sidebar-expanded" : ""} ${isMobile ? "app-sidebar-mobile" : ""}`}
      theme="light"
      trigger={null}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Brand Header */}
      <div className="sidebar-brand-row">
        <div
          className="sidebar-brand"
          onClick={() => navigate(ROUTES.dashboard)}
          role="button"
          tabIndex={0}
          aria-label="Unified Automation Dashboard"
        >
          <span className="sidebar-brand-mark">
            <ThunderboltFilled />
          </span>
          {!effectiveCollapsed && (
            <div className="sidebar-brand-text">
              <Text strong>Unified</Text>
              <Text>Automation</Text>
            </div>
          )}
        </div>
      </div>

      {/* Quick Search Button */}
      <div className="sidebar-search-container">
        <div
          className="sidebar-search-btn"
          onClick={() => {
            window.dispatchEvent(new CustomEvent("ua:open-command-palette"));
            window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
          }}
          role="button"
          tabIndex={0}
          title="Search commands and workflows (Ctrl K)"
        >
          <SearchOutlined style={{ color: "#818cf8", fontSize: 15 }} />
          {!effectiveCollapsed && (
            <>
              <span className="sidebar-search-placeholder">Quick Search</span>
              <kbd className="sidebar-kbd">Ctrl K</kbd>
            </>
          )}
        </div>
      </div>

      {/* Main Navigation Menu */}
      <Menu
        mode="inline"
        selectedKeys={[activeKey]}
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

      {/* Workspace Status Card (When Expanded) */}
      {!effectiveCollapsed && (
        <div className="sidebar-workspace-card">
          <Text className="sidebar-card-kicker">Workspace</Text>
          <Text strong className="sidebar-card-title">
            {user?.organizationName || "Unified Automation"}
          </Text>
          <div className="sidebar-card-status">
            <span />
            Live systems online
          </div>
        </div>
      )}

      {/* Bottom User Profile & Controls Panel */}
      <div className="sidebar-footer-panel">
        {!effectiveCollapsed ? (
          <div className="sidebar-user-expanded">
            <Dropdown
              menu={{ items: userMenuItems }}
              placement="topRight"
              trigger={["click"]}
              open={userMenuOpen}
              onOpenChange={handleUserMenuOpenChange}
            >
              <div className="sidebar-user-info" role="button" tabIndex={0}>
                <Avatar
                  src={user?.avatarUrl}
                  icon={<UserOutlined />}
                  style={{ backgroundColor: "#4f46e5", flexShrink: 0 }}
                  size={34}
                />
                <div className="sidebar-user-text">
                  <Text strong className="sidebar-user-name">
                    {user?.firstName ? `${user.firstName} ${user.lastName || ""}` : user?.username}
                  </Text>
                  <Text type="secondary" className="sidebar-user-email">
                    {user?.email}
                  </Text>
                </div>
              </div>
            </Dropdown>

            <div className="sidebar-user-actions">
              <Tooltip title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                <Button
                  type="text"
                  shape="circle"
                  size="small"
                  icon={isDark ? <BulbFilled style={{ color: "#fbbf24", fontSize: 16 }} /> : <BulbOutlined style={{ fontSize: 16 }} />}
                  onClick={() => dispatch(setTheme(isDark ? "light" : "dark"))}
                  className="sidebar-action-btn"
                />
              </Tooltip>

              <Dropdown
                menu={{ items: notificationItems }}
                placement="topRight"
                trigger={["click", "hover"]}
                open={notifMenuOpen}
                onOpenChange={handleNotifMenuOpenChange}
              >
                <Button
                  type="text"
                  shape="circle"
                  size="small"
                  className="sidebar-action-btn"
                  icon={
                    hasPending ? (
                      <Badge count={pendingCounts.totalPending} size="small" offset={[2, -2]}>
                        <BellOutlined style={{ fontSize: 16, color: "#f59e0b" }} />
                      </Badge>
                    ) : (
                      <Badge dot status="success" offset={[-1, 1]}>
                        <BellOutlined style={{ fontSize: 16 }} />
                      </Badge>
                    )
                  }
                />
              </Dropdown>

              <Tooltip title="Logout">
                <Button
                  type="text"
                  shape="circle"
                  size="small"
                  icon={<LogoutOutlined style={{ fontSize: 15 }} />}
                  danger
                  onClick={() => dispatch(logout())}
                  className="sidebar-action-btn"
                />
              </Tooltip>
            </div>
          </div>
        ) : (
          /* Collapsed View (72px) */
          <div className="sidebar-user-collapsed">
            <Dropdown
              menu={{ items: notificationItems }}
              placement="topRight"
              trigger={["click", "hover"]}
              open={notifMenuOpen}
              onOpenChange={handleNotifMenuOpenChange}
            >
              <Button
                type="text"
                shape="circle"
                size="small"
                className="sidebar-collapsed-btn"
                icon={
                  hasPending ? (
                    <Badge count={pendingCounts.totalPending} size="small" offset={[2, -2]}>
                      <BellOutlined style={{ fontSize: 18, color: "#f59e0b" }} />
                    </Badge>
                  ) : (
                    <BellOutlined style={{ fontSize: 17 }} />
                  )
                }
              />
            </Dropdown>

            <Dropdown
              menu={{ items: userMenuItems }}
              placement="topRight"
              trigger={["click"]}
              open={userMenuOpen}
              onOpenChange={handleUserMenuOpenChange}
            >
              <Avatar
                src={user?.avatarUrl}
                icon={<UserOutlined />}
                style={{ backgroundColor: "#4f46e5", cursor: "pointer" }}
                size={34}
              />
            </Dropdown>
          </div>
        )}
      </div>
    </Layout.Sider>
  );
}
