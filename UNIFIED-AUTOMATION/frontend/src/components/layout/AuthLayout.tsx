import { Card, Col, Layout, Row, Typography } from "antd";
import type { ReactNode } from "react";
import logo from "../../assets/unified-automation-logo.svg";

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

export function AuthLayout({ children, subtitle, title }: AuthLayoutProps) {
  return (
    <Layout className="auth-shell">
      <Row justify="center" align="middle" gutter={[28, 28]} className="auth-row">
        <Col xs={24} lg={10} xl={9}>
          <div className="auth-proof-panel">
            <span className="auth-proof-kicker">Automation OS for modern teams</span>
            <Typography.Title level={1} className="auth-proof-title">
              Build, trigger, and monitor every workflow from one control room.
            </Typography.Title>
            <Typography.Paragraph style={{ color: "rgba(255,255,255,0.72)", margin: 0 }}>
              Multi-company workspaces, API keys, role-based access, execution logs, and visual workflow design are wired into one SaaS-ready platform.
            </Typography.Paragraph>
            <div className="auth-proof-grid">
              <div className="auth-proof-metric"><strong>RBAC</strong><span>admin controls</span></div>
              <div className="auth-proof-metric"><strong>API</strong><span>external triggers</span></div>
              <div className="auth-proof-metric"><strong>Logs</strong><span>execution audit</span></div>
            </div>
          </div>
        </Col>
        <Col xs={24} sm={20} md={14} lg={8} xl={7}>
          <Card className="auth-card">
            <img src={logo} alt="Unified Automation" className="auth-logo" />
            <Typography.Title level={2}>{title}</Typography.Title>
            <Typography.Paragraph type="secondary">{subtitle}</Typography.Paragraph>
            {children}
          </Card>
        </Col>
      </Row>
    </Layout>
  );
}
