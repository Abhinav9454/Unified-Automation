import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button, Card, Col, Layout, Row, Typography } from "antd";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { setTheme } from "../../store/slices/uiSlice";
import { ROUTES } from "../../utils/constants";
import { BrandLogo } from "../common/BrandLogo";

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

export function AuthLayout({ children, subtitle, title }: AuthLayoutProps) {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.ui.theme);
  const isDark = theme === "dark";

  const handleToggleTheme = () => {
    const nextTheme = isDark ? "light" : "dark";
    dispatch(setTheme(nextTheme));
    if (typeof document !== "undefined") {
      document.body.setAttribute("data-theme", nextTheme);
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("ua_theme", nextTheme);
    }
  };

  return (
    <Layout className="auth-shell">
      {/* Top Header Bar */}
      <div className="auth-top-bar">
        <Link to={ROUTES.home} className="auth-nav-back">
          <ArrowLeftOutlined />
          <span>Back to Home</span>
        </Link>
        <Button
          size="middle"
          onClick={handleToggleTheme}
          className="auth-theme-btn"
          aria-label="Toggle Theme"
        >
          {isDark ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </Button>
      </div>

      <Row justify="center" align="middle" gutter={[32, 32]} className="auth-row">
        {/* Left Side: Product OS Value Showcase */}
        <Col xs={24} lg={11} xl={10}>
          <div className="auth-proof-panel">
            <span className="auth-proof-kicker">AUTOMATION OS FOR MODERN TEAMS</span>
            <Typography.Title
              level={1}
              className="auth-proof-title"
              style={{ color: "#ffffff", margin: 0, fontWeight: 800, fontSize: 34, lineHeight: 1.25 }}
            >
              Build, trigger, and monitor every workflow from one control room.
            </Typography.Title>
            <Typography.Paragraph
              style={{ color: "rgba(255, 255, 255, 0.82)", margin: 0, fontSize: 15, lineHeight: 1.6 }}
            >
              Multi-company workspaces, API keys, role-based access, execution logs, and visual workflow design are wired into one SaaS-ready platform.
            </Typography.Paragraph>
            <div className="auth-proof-grid">
              <div className="auth-proof-metric">
                <strong style={{ color: "#ffffff" }}>RBAC</strong>
                <span style={{ color: "rgba(255, 255, 255, 0.85)" }}>admin controls</span>
              </div>
              <div className="auth-proof-metric">
                <strong style={{ color: "#ffffff" }}>API</strong>
                <span style={{ color: "rgba(255, 255, 255, 0.85)" }}>external triggers</span>
              </div>
              <div className="auth-proof-metric">
                <strong style={{ color: "#ffffff" }}>Logs</strong>
                <span style={{ color: "rgba(255, 255, 255, 0.85)" }}>execution audit</span>
              </div>
            </div>
          </div>
        </Col>

        {/* Right Side: Glassmorphic Auth Form Card */}
        <Col xs={24} sm={20} md={14} lg={9} xl={8}>
          <Card className="auth-card" bordered={false}>
            <div style={{ marginBottom: 20 }}>
              <BrandLogo size="md" clickable={false} showSubtitle={true} />
            </div>
            <Typography.Title level={2} className="auth-card-title">
              {title}
            </Typography.Title>
            <Typography.Paragraph className="auth-card-subtitle">
              {subtitle}
            </Typography.Paragraph>
            {children}
          </Card>
        </Col>
      </Row>
    </Layout>
  );
}
