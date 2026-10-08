import {
  BellOutlined,
  BulbFilled,
  BulbOutlined,
  LogoutOutlined,
  SearchOutlined,
  SettingOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Avatar, Badge, Button, Dropdown, Input, Layout, Space, Tag, Tooltip, Typography, type MenuProps } from "antd";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { logout } from "../../store/slices/authSlice";
import { setTheme } from "../../store/slices/uiSlice";
import { ROUTES } from "../../utils/constants";

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { user, isAdmin } = useAuth();
  const themeMode = useAppSelector((state) => state.ui.theme);
  const isDark = themeMode === "dark";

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
          <Typography.Text strong style={{ display: "block" }}>
            {user?.firstName ? `${user.firstName} ${user.lastName || ""}` : user?.username}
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

  const notificationItems: MenuProps["items"] = [
    {
      key: "status-ok",
      label: (
        <div style={{ padding: "4px 8px" }}>
          <Typography.Text strong style={{ display: "block", color: "#10b981" }}>
            ● All Systems Operational
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Workflows and webhooks are active.
          </Typography.Text>
        </div>
      ),
    },
  ];

  return (
    <Layout.Header className="app-header">
      <Space className="header-left">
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
            prefix={<SearchOutlined style={{ color: "var(--color-primary, #0f766e)" }} />}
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

        <Dropdown menu={{ items: notificationItems }} placement="bottomRight" trigger={["hover", "click"]}>
          <Button
            className="header-icon-button"
            type="text"
            shape="circle"
            aria-label="Notifications"
            icon={
              <Badge dot status="success" offset={[-2, 2]}>
                <BellOutlined style={{ fontSize: 17 }} />
              </Badge>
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
            <Tag
              color={isAdmin ? "blue" : "green"}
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
