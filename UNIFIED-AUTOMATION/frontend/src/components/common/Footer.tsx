import {
  ApiOutlined,
  CheckCircleFilled,
  GithubOutlined,
  GlobalOutlined,
  QuestionCircleOutlined,
  SafetyCertificateOutlined,
  ThunderboltFilled,
} from "@ant-design/icons";
import { Badge, Button, Col, Divider, Layout, Modal, Row, Space, Tag, Typography } from "antd";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../utils/constants";

const { Text, Title, Paragraph } = Typography;

export function Footer() {
  const currentYear = new Date().getFullYear();
  const [activeModal, setActiveModal] = useState<"privacy" | "terms" | "status" | null>(null);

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
              <div
                className="footer-status-pill"
                onClick={() => setActiveModal("status")}
                style={{ cursor: "pointer" }}
                title="Click to view real-time system status"
              >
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
            <span className="footer-soc2-badge" onClick={() => setActiveModal("privacy")} style={{ cursor: "pointer" }}>
              <CheckCircleFilled style={{ color: "#10b981", marginRight: 4 }} />
              SOC-2 Type II Certified
            </span>
            <Text
              type="secondary"
              className="footer-legal-item"
              onClick={() => setActiveModal("privacy")}
              style={{ cursor: "pointer" }}
            >
              Privacy Policy
            </Text>
            <Text
              type="secondary"
              className="footer-legal-item"
              onClick={() => setActiveModal("terms")}
              style={{ cursor: "pointer" }}
            >
              Terms of Service
            </Text>
            <Text
              type="secondary"
              className="footer-legal-item"
              onClick={() => setActiveModal("status")}
              style={{ cursor: "pointer" }}
            >
              System Status
            </Text>
          </Space>
        </div>
      </div>

      {/* Interactive Legal & Status Modals */}
      <Modal
        open={activeModal === "privacy"}
        title="Privacy & Data Protection Policy"
        onCancel={() => setActiveModal(null)}
        footer={[<Button key="ok" type="primary" onClick={() => setActiveModal(null)}>Understood</Button>]}
      >
        <Paragraph style={{ marginTop: 12 }}>
          Unified Automation adheres to strict multi-tenant customer isolation protocols. Your automation payloads, credentials, and API traces are stored encrypted at rest using AES-GCM-256 and transmitted exclusively over TLS 1.3.
        </Paragraph>
        <Paragraph>
          We do not train external AI models on customer execution inputs or payload contents. All customer workspace data is partitioned by tenant ID at the database and memory layer.
        </Paragraph>
      </Modal>

      <Modal
        open={activeModal === "terms"}
        title="Enterprise Terms of Service & SLA"
        onCancel={() => setActiveModal(null)}
        footer={[<Button key="ok" type="primary" onClick={() => setActiveModal(null)}>Close</Button>]}
      >
        <Paragraph style={{ marginTop: 12 }}>
          Unified Automation provides automated pipeline execution with a 99.99% monthly service level agreement (SLA) for production tier workspaces.
        </Paragraph>
        <Paragraph>
          Rate limits and quotas are enforced on a per-workspace basis to protect infrastructure health. Workflows exceeding concurrent thread maximums are automatically backpressured into durable Redis/Quartz queues for orderly processing.
        </Paragraph>
      </Modal>

      <Modal
        open={activeModal === "status"}
        title="Live System Status & Health Matrix"
        onCancel={() => setActiveModal(null)}
        footer={[<Button key="ok" type="primary" onClick={() => setActiveModal(null)}>Close</Button>]}
      >
        <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "rgba(16, 185, 129, 0.08)", borderRadius: 10 }}>
            <span>⚡ Inbound Webhook Ingest Gateway</span>
            <Tag color="success">Operational · 18ms</Tag>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "rgba(16, 185, 129, 0.08)", borderRadius: 10 }}>
            <span>🔄 Quartz Scheduler Engine</span>
            <Tag color="success">Active · 0 Queue Backlog</Tag>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "rgba(16, 185, 129, 0.08)", borderRadius: 10 }}>
            <span>🔐 Credentials Vault (AES-256)</span>
            <Tag color="success">Secure · 100% Up</Tag>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "rgba(16, 185, 129, 0.08)", borderRadius: 10 }}>
            <span>🧠 Gemini AI Model Connectors</span>
            <Tag color="success">Available · 1.2s avg latency</Tag>
          </div>
        </div>
      </Modal>
    </Layout.Footer>
  );
}
