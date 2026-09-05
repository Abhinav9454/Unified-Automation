import {
  BellOutlined,
  LogoutOutlined,
  SearchOutlined,
  SettingOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Avatar, Badge, Button, Dropdown, Input, Layout, Space, Typography, type MenuProps } from "antd";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAppDispatch } from "../../store/hooks";
import { logout } from "../../store/slices/authSlice";
import { ROUTES } from "../../utils/constants";

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { user } = useAuth();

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
      key: "profile",
      icon: <UserOutlined />,
      label: "Profile",
    },
    {
      key: "settings",
      icon: <SettingOutlined />,
      label: "Settings",
    },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Logout",
    },
  ];

  const notificationItems: MenuProps["items"] = [{ key: "status", label: "No critical alerts" }];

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
      <Space className="header-actions" size={10}>
        <Input
          className="header-search"
          prefix={<SearchOutlined />}
          placeholder="Search..."
          readOnly
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
          onFocus={(event) => {
            event.currentTarget.blur();
            window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
          }}
        />
        <Dropdown menu={{ items: notificationItems }} placement="bottomRight" trigger={["hover", "click"]}>
          <Button
            className="header-icon-button"
            type="text"
            aria-label="Notifications"
            icon={
              <Badge dot offset={[1, 1]}>
                <BellOutlined />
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
            <Avatar src={user?.avatarUrl} icon={<UserOutlined />} />
            <span>{user?.firstName || user?.username || "User"}</span>
          </Space>
        </Dropdown>
      </Space>
    </Layout.Header>
  );
}
