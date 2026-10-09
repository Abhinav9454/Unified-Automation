import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  MenuOutlined,
} from "@ant-design/icons";
import { Button, Grid, Layout, Space, Tooltip, Typography } from "antd";
import { useEffect, useMemo, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChatBot } from "../common/ChatBot";
import { CommandPalette } from "../common/CommandPalette";
import { Footer } from "../common/Footer";
import { Sidebar } from "../common/Sidebar";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { setSidebarCollapsed, toggleSidebar } from "../../store/slices/uiSlice";

type AppLayoutProps = {
  children: ReactNode;
};

export function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const dispatch = useAppDispatch();
  const sidebarCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed);

  // Keyboard navigation shortcuts: Alt+Left to go back, Alt+Right to go forward
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        navigate(-1);
      } else if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        navigate(1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  const breadcrumbs = useMemo(() => {
    const p = location.pathname;
    if (p === "/" || p === "/dashboard") return "Dashboard";
    if (p.startsWith("/templates")) return "Templates";
    if (p.startsWith("/developer")) return "Developer / Webhook Simulator";
    if (p.startsWith("/tools")) return "Tool Library";
    if (p === "/workflows/new") return "Workflows / New Workflow";
    if (p.includes("/edit")) return "Workflows / Designer";
    if (p.includes("/execute") || p.includes("/executions")) return "Workflows / Visual Replay Debugger";
    if (p.includes("/logs")) return "Workflows / Execution Logs";
    if (p.startsWith("/workflows/")) return "Workflows / Detail";
    if (p === "/workflows") return "Workflows";
    if (p.startsWith("/tasks/")) return "Tasks / Task Detail";
    if (p === "/tasks") return "Tasks";
    if (p === "/reports/scheduled") return "Reports / Scheduled";
    if (p.startsWith("/reports")) return "Reports / Builder";
    if (p.startsWith("/credentials")) return "Security / Credentials";
    if (p.startsWith("/audit-logs")) return "Security / Audit Logs";
    if (p.startsWith("/invites")) return "Workspace / Invites";
    if (p.startsWith("/approvals")) return "Operations / Approvals";
    if (p.startsWith("/profile")) return "Account / Profile";
    if (p.startsWith("/billing")) return "Account / Billing & Plans";
    if (p.startsWith("/admin/users")) return "Admin / Users";
    if (p.startsWith("/admin/api-keys")) return "Admin / API Keys";
    if (p.startsWith("/admin/roles")) return "Admin / Roles";
    if (p.startsWith("/admin/settings")) return "Admin / Settings";
    if (p.startsWith("/admin/organizations")) return "Admin / Organizations";
    return "Workspace";
  }, [location.pathname]);

  return (
    <Layout className="app-shell">
      <Sidebar />
      {isMobile && !sidebarCollapsed ? (
        <button
          type="button"
          className="mobile-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => dispatch(setSidebarCollapsed(true))}
        />
      ) : null}
      <Layout className="app-main">
        {/* Sleek History & Context Navigation Bar */}
        <div className="app-history-bar">
          <div className="app-history-left">
            {isMobile && (
              <Button
                type="text"
                icon={<MenuOutlined style={{ fontSize: 16 }} />}
                onClick={() => dispatch(toggleSidebar())}
                aria-label="Toggle navigation"
                className="mobile-hamburger-btn"
              />
            )}
            <Space size={4} className="app-history-arrows">
              <Tooltip title="Go Back (Alt + ←)">
                <Button
                  type="text"
                  shape="circle"
                  size="small"
                  icon={<ArrowLeftOutlined style={{ fontSize: 13 }} />}
                  onClick={() => navigate(-1)}
                  className="history-nav-btn"
                  aria-label="Go Back"
                />
              </Tooltip>
              <Tooltip title="Go Forward (Alt + →)">
                <Button
                  type="text"
                  shape="circle"
                  size="small"
                  icon={<ArrowRightOutlined style={{ fontSize: 13 }} />}
                  onClick={() => navigate(1)}
                  className="history-nav-btn"
                  aria-label="Go Forward"
                />
              </Tooltip>
            </Space>
            <span className="app-history-divider" />
            <Typography.Text className="app-history-breadcrumb">
              {breadcrumbs}
            </Typography.Text>
          </div>
        </div>

        <Layout.Content className="page-content">{children}</Layout.Content>
        <Footer />
        <CommandPalette />
        <ChatBot />
      </Layout>
    </Layout>
  );
}
