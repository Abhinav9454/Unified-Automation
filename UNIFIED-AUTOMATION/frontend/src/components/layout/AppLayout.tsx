import { MenuOutlined } from "@ant-design/icons";
import { Button, Grid, Layout } from "antd";
import type { ReactNode } from "react";
import { ChatBot } from "../common/ChatBot";
import { CommandPalette } from "../common/CommandPalette";
import { Footer } from "../common/Footer";
import { Header } from "../common/Header";
import { Sidebar } from "../common/Sidebar";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { setSidebarCollapsed, toggleSidebar } from "../../store/slices/uiSlice";

type AppLayoutProps = {
  children: ReactNode;
};

export function AppLayout({ children }: AppLayoutProps) {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const dispatch = useAppDispatch();
  const sidebarCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed);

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
        {isMobile ? (
          <Button
            type="primary"
            shape="circle"
            icon={<MenuOutlined />}
            className="mobile-nav-trigger"
            aria-label={sidebarCollapsed ? "Open navigation" : "Close navigation"}
            onClick={() => dispatch(toggleSidebar())}
          />
        ) : null}
        <Header />
        <Layout.Content className="page-content">{children}</Layout.Content>
        <Footer />
        <CommandPalette />
        <ChatBot />
      </Layout>
    </Layout>
  );
}
