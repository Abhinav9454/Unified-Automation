import {
  ApiOutlined,
  CheckCircleFilled,
  GithubOutlined,
  GlobalOutlined,
  QuestionCircleOutlined,
  SafetyCertificateOutlined,
  ThunderboltFilled,
} from "@ant-design/icons";
import { Col, Divider, Layout, Row, Space, Typography } from "antd";
import { Link } from "react-router-dom";
import { ROUTES } from "../../utils/constants";

const { Text, Title, Paragraph } = Typography;

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <Layout.Footer className="app-footer">
      <div className="footer-container">
        {/* Main Footer Links & Branding */}
        <Row gutter={[32, 24]} className="footer-top-row">
          <Col xs={24} sm={24} md={8} lg={7}>
            <div className="footer-brand-column">
              <Space align="center" className="footer-brand-lockup">
                <div className="footer-brand-mark">
                  <ThunderboltFilled />
                </div>
                <div>
                  <Title level={5} className="footer-brand-title">
                    Unified Automation
                  </Title>
                  <Text className="footer-brand-subtitle">
                    Intelligent Orchestration Engine
                  </Text>
                </div>
              </Space>
              <Paragraph className="footer-brand-description">
                Enterprise workflow automation, task execution pipelines, and distributed event triggers with real-time auditability.
              </Paragraph>
              <div className="footer-status-pill">
                <span className="footer-status-pulse" />
                <span className="footer-status-text">All Systems Operational · 99.99%</span>
              </div>
            </div>
          </Col>

          <Col xs={12} sm={8} md={5} lg={5}>
            <div className="footer-nav-column">
              <Text strong className="footer-column-heading">Platform</Text>
              <ul className="footer-nav-list">
                <li><Link to={ROUTES.dashboard}>Command Dashboard</Link></li>
                <li><Link to={ROUTES.workflows}>Automated Workflows</Link></li>
                <li><Link to={ROUTES.templates}>Blueprint Templates</Link></li>
                <li><Link to={ROUTES.tasks}>Task Registry</Link></li>
                <li><Link to={ROUTES.tools}>Integrations & Tools</Link></li>
              </ul>
            </div>
          </Col>

          <Col xs={12} sm={8} md={5} lg={6}>
            <div className="footer-nav-column">
              <Text strong className="footer-column-heading">Governance & Security</Text>
              <ul className="footer-nav-list">
                <li><Link to={ROUTES.approvals}>Review & Approvals</Link></li>
                <li><Link to={ROUTES.auditLogs}>Audit Event Logs</Link></li>
                <li><Link to={ROUTES.credentials}>Secure Vault & Keys</Link></li>
                <li><Link to={ROUTES.reports}>Analytics & Reports</Link></li>
                <li><Link to={ROUTES.billing}>Workspace Quotas</Link></li>
              </ul>
            </div>
          </Col>

          <Col xs={24} sm={8} md={6} lg={6}>
            <div className="footer-nav-column">
              <Text strong className="footer-column-heading">Developer & Support</Text>
              <ul className="footer-nav-list">
                <li>
                  <a href="/api/swagger-ui.html" target="_blank" rel="noreferrer">
                    <ApiOutlined /> OpenAPI / Swagger Spec
                  </a>
                </li>
                <li><Link to={ROUTES.developer}><ThunderboltFilled /> Webhook Simulator</Link></li>
                <li>
                  <a href="https://github.com/Abhinav9454/Unified-Automation" target="_blank" rel="noreferrer">
                    <GithubOutlined /> GitHub Repository
                  </a>
                </li>
                <li><Link to={ROUTES.profile}><SafetyCertificateOutlined /> Security & Profile</Link></li>
              </ul>
            </div>
          </Col>
        </Row>

        <Divider className="footer-divider" />

        {/* Bottom Bar */}
        <div className="footer-bottom-bar">
          <div className="footer-copyright">
            <Text type="secondary">
              © {currentYear} Unified Automation Inc. All rights reserved.
            </Text>
            <span className="footer-version-tag">v2.4.0 Enterprise</span>
          </div>

          <Space size={16} className="footer-legal-links" wrap>
            <span className="footer-soc2-badge">
              <CheckCircleFilled style={{ color: "#10b981", marginRight: 4 }} />
              SOC-2 Compliant
            </span>
            <Text type="secondary" className="footer-legal-item">Privacy Policy</Text>
            <Text type="secondary" className="footer-legal-item">Terms of Service</Text>
            <Text type="secondary" className="footer-legal-item">System Status</Text>
          </Space>
        </div>
      </div>
    </Layout.Footer>
  );
}
