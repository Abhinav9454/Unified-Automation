import {
  BellOutlined,
  BulbFilled,
  BulbOutlined,
  CheckCircleOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SearchOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Avatar, Badge, Button, Dropdown, Input, Layout, Space, Tag, Tooltip, Typography, type MenuProps } from "antd";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useGetPendingCountsQuery } from "../../services/approvalService";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { logout } from "../../store/slices/authSlice";
import { setTheme, toggleSidebar } from "../../store/slices/uiSlice";
import { ROUTES } from "../../utils/constants";

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { user, isAdmin } = useAuth();
  const themeMode = useAppSelector((state) => state.ui.theme);
  const sidebarCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const isDark = themeMode === "dark";

  // Polling every 10 seconds for real-time connection to user requests
  const { data: pendingData } = useGetPendingCountsQuery(undefined, {
    pollingInterval: 10000,
    skip: !user,
  });

  const pendingCounts = pendingData?.data || { pendingApprovals: 0, pendingUsers: 0, totalPending: 0 };
  const hasPending = pendingCounts.totalPending > 0;

  const pageTitle = useMemo(() => {
    const segment = location.pathname.split("/").filter(Boolean).pop();
    if (!segment) {
      return "Dashboard";
    }
    return segment
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }, [location.pathname]);

  const items: MenuProps["items"] = [
    {
      key: "user-info",
      label: (
        <div style={{ padding: "4px 0" }}>
          <Typography.Text strong style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span>{user?.firstName ? `${user.firstName} ${user.lastName || ""}` : user?.username}</span>
            {(user?.approvalStatus === "APPROVED" || isAdmin) && (
              <Tag color="success" style={{ margin: 0, fontSize: 10, padding: "0 6px", borderRadius: 10 }}>
                ✓ Verified
              </Tag>
            )}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {user?.email}
          </Typography.Text>
        </div>
      ),
      disabled: true,
    },
    { type: "divider" },
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "My Profile",
    },
    ...(isAdmin
      ? [
          {
            key: "approvals",
            icon: <CheckCircleOutlined />,
            label: `Review Queue ${hasPending ? `(${pendingCounts.totalPending})` : ""}`,
          },
          {
            key: "settings",
            icon: <SettingOutlined />,
            label: "System Settings",
          },
        ]
      : []),
    { type: "divider" },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      danger: true,
      label: "Logout",
    },
  ];

  const notificationItems: MenuProps["items"] = useMemo(() => {
    if (!isAdmin) {
      return [
        {
          key: "status-ok",
          label: (
            <div style={{ padding: "4px 8px" }}>
              <Typography.Text strong style={{ display: "block", color: "#10b981" }}>
                ● All Systems Operational
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Workflows and automations active.
              </Typography.Text>
            </div>
          ),
        },
      ];
    }

    if (!hasPending) {
      return [
        {
          key: "no-pending",
          label: (
            <div style={{ padding: "6px 8px", minWidth: 220 }}>
              <Typography.Text strong style={{ display: "block", color: "#10b981" }}>
                ● All Caught Up!
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                No pending user requests waiting for review.
              </Typography.Text>
            </div>
          ),
        },
      ];
    }

    const itemsList: MenuProps["items"] = [];

    if (pendingCounts.pendingApprovals > 0) {
      itemsList.push({
        key: "workflow-reqs",
        icon: <ThunderboltOutlined style={{ color: "#f59e0b" }} />,
        label: (
          <div style={{ padding: "4px 0" }}>
            <Typography.Text strong style={{ display: "block", color: "#f59e0b" }}>
              {pendingCounts.pendingApprovals} Workflow & Task {pendingCounts.pendingApprovals > 1 ? "Requests" : "Request"}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Users waiting for execution verification.
            </Typography.Text>
          </div>
        ),
      });
    }

    if (pendingCounts.pendingUsers > 0) {
      itemsList.push({
        key: "user-reqs",
        icon: <UserAddOutlined style={{ color: "#3b82f6" }} />,
        label: (
          <div style={{ padding: "4px 0" }}>
            <Typography.Text strong style={{ display: "block", color: "#3b82f6" }}>
              {pendingCounts.pendingUsers} New User Registration {pendingCounts.pendingUsers > 1 ? "Requests" : "Request"}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Awaiting admin verification & activation.
            </Typography.Text>
          </div>
        ),
      });
    }

    itemsList.push({ type: "divider" });
    itemsList.push({
      key: "open-approvals",
      label: (
        <Button type="primary" block size="small" style={{ fontWeight: 600 }}>
          Open Review & Approvals Center →
        </Button>
      ),
    });

    return itemsList;
  }, [isAdmin, hasPending, pendingCounts]);

  return (
    <Layout.Header className="app-header">
      <Space className="header-left" size={12}>
        <Button
          type="text"
          icon={sidebarCollapsed ? <MenuUnfoldOutlined style={{ fontSize: 18 }} /> : <MenuFoldOutlined style={{ fontSize: 18 }} />}
          className="header-menu-button"
          onClick={() => dispatch(toggleSidebar())}
          aria-label={sidebarCollapsed ? "Expand navigation sidebar" : "Collapse navigation sidebar"}
        />
        <div className="header-title-block">
          <Typography.Text className="header-eyebrow">
            {user?.organizationName ? `${user.organizationName} Workspace` : "Unified Automation"}
          </Typography.Text>
          <Typography.Title level={4} className="header-title">
            {pageTitle}
          </Typography.Title>
        </div>
      </Space>

      <Space className="header-actions" size={12}>
        <div
          className="header-search-wrapper"
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
          role="button"
          tabIndex={0}
        >
          <Input
            className="header-search"
            prefix={<SearchOutlined style={{ color: "var(--color-primary, #6366f1)" }} />}
            suffix={<kbd className="search-kbd-chip">Ctrl K</kbd>}
            placeholder="Search commands, workflows..."
            readOnly
          />
        </div>

        <Tooltip title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
          <Button
            className="header-icon-button theme-toggle-btn"
            type="text"
            shape="circle"
            aria-label="Toggle Theme"
            icon={isDark ? <BulbFilled style={{ color: "#fbbf24", fontSize: 18 }} /> : <BulbOutlined style={{ fontSize: 18 }} />}
            onClick={() => dispatch(setTheme(isDark ? "light" : "dark"))}
          />
        </Tooltip>

        <Dropdown
          menu={{
            items: notificationItems,
            onClick: ({ key }) => {
              if (key === "workflow-reqs" || key === "open-approvals") {
                navigate(ROUTES.approvals);
              } else if (key === "user-reqs") {
                navigate(`${ROUTES.approvals}?tab=users`);
              }
            },
          }}
          placement="bottomRight"
          trigger={["hover", "click"]}
        >
          <Button
            className="header-icon-button"
            type="text"
            shape="circle"
            aria-label="Notifications"
            icon={
              hasPending ? (
                <Badge count={pendingCounts.totalPending} size="small" offset={[4, -4]}>
                  <BellOutlined style={{ fontSize: 18, color: "#f59e0b" }} />
                </Badge>
              ) : (
                <Badge dot status="success" offset={[-2, 2]}>
                  <BellOutlined style={{ fontSize: 17 }} />
                </Badge>
              )
            }
          />
        </Dropdown>

        <Dropdown
          menu={{
            items,
            onClick: ({ key }) => {
              if (key === "profile") {
                navigate(ROUTES.profile);
              }
              if (key === "approvals") {
                navigate(ROUTES.approvals);
              }
              if (key === "settings") {
                navigate(ROUTES.adminSettings);
              }
              if (key === "logout") {
                dispatch(logout());
                navigate(ROUTES.login);
              }
            },
          }}
          placement="bottomRight"
          trigger={["hover", "click"]}
        >
          <Space className="user-menu" role="button" tabIndex={0}>
            <Avatar
              src={user?.avatarUrl}
              icon={<UserOutlined />}
              style={{
                backgroundColor: isAdmin ? "#0f766e" : "#2563eb",
                boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
              }}
            />
            <span className="user-menu-name">{user?.firstName || user?.username || "User"}</span>
            {(user?.approvalStatus === "APPROVED" || isAdmin) && (
              <Tag
                color="success"
                style={{
                  margin: 0,
                  fontSize: 10,
                  fontWeight: 700,
                  borderRadius: 6,
                  padding: "0 5px",
                }}
              >
                ✓
              </Tag>
            )}
            <Tag
              color={isAdmin ? "blue" : "default"}
              style={{
                margin: 0,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.5px",
                borderRadius: 6,
                padding: "1px 6px",
              }}
            >
              {isAdmin ? "ADMIN" : "USER"}
            </Tag>
          </Space>
        </Dropdown>
      </Space>
    </Layout.Header>
  );
}
