import {
  ApiOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined,
  DashboardOutlined,
  KeyOutlined,
  LineChartOutlined,
  PlayCircleOutlined,
  RocketOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { Button, Col, Layout, Row, Space, Tag, Typography } from "antd";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../utils/constants";

const workflowSteps = [
  { title: "Capture", copy: "Receive webhooks, cron schedules, or API-triggered events across every workspace." },
  { title: "Route", copy: "Use conditions, loops, approvals, and reusable sub-workflows to branch with confidence." },
  { title: "Operate", copy: "Track execution health, logs, and API surface from one control room." },
];

const featureCards = [
  {
    icon: <ThunderboltOutlined />,
    title: "Production Workflow Engine",
    copy: "Visual DAG designer, retries, scheduling, webhook endpoints, and live execution monitoring already wired in.",
  },
  {
    icon: <SafetyCertificateOutlined />,
    title: "Multi-Tenant Security",
    copy: "Organization isolation, role-based access, API keys, audit logs, credentials, and approval gates in one platform.",
  },
  {
    icon: <ApiOutlined />,
    title: "Developer-Ready Surface",
    copy: "Public trigger APIs, webhook URLs, Swagger docs, command palette shortcuts, and a growing SaaS operations console.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  return (
    <Layout className="landing-shell">
      <header className="landing-header">
        <Link to={ROUTES.home} className="landing-brand">
          <span className="landing-brand-mark">UA</span>
          <span className="landing-brand-copy">
            <strong>Unified Automation</strong>
            <span>Workflow OS for modern SaaS teams</span>
          </span>
        </Link>
        <Space size={10}>
          {isAuthenticated ? (
            <Button
              type="primary"
              icon={<DashboardOutlined />}
              onClick={() => navigate(ROUTES.dashboard)}
              style={{ fontWeight: 600 }}
            >
              Open Workspace ({user?.organizationName || "Platform"})
            </Button>
          ) : (
            <>
              <Button onClick={() => navigate(ROUTES.login)}>Sign In</Button>
              <Button
                type="primary"
                icon={<RocketOutlined />}
                onClick={() => navigate(ROUTES.login + "?demo=true")}
                style={{
                  background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                  border: "none",
                  fontWeight: 600,
                }}
              >
                1-Click Workspace
              </Button>
              <Button onClick={() => navigate(ROUTES.register)}>Create Account</Button>
            </>
          )}
        </Space>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <Tag className="landing-kicker">SaaS Automation Platform</Tag>
            <Typography.Title className="landing-title">
              Build secure workflow pipelines, expose product APIs, and run operations from one command center.
            </Typography.Title>
            <Typography.Paragraph className="landing-subtitle">
              Unified Automation gives product, support, and platform teams a single control layer for scheduled jobs,
              webhook triggers, approvals, credentials, logs, and customer-isolated execution.
            </Typography.Paragraph>
            <Space wrap size={12}>
              {isAuthenticated ? (
                <>
                  <Button
                    type="primary"
                    size="large"
                    icon={<DashboardOutlined />}
                    onClick={() => navigate(ROUTES.dashboard)}
                    style={{
                      background: "linear-gradient(135deg, #6366f1, #06b6d4)",
                      border: "none",
                      fontWeight: 700,
                    }}
                  >
                    Go to Workspace Dashboard
                  </Button>
                  <Button size="large" icon={<PlayCircleOutlined />} onClick={() => navigate(ROUTES.developer)}>
                    Explore Developer Console
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="primary"
                    size="large"
                    icon={<RocketOutlined />}
                    onClick={() => navigate(ROUTES.login + "?demo=true")}
                    style={{
                      background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 50%, #06b6d4 100%)",
                      border: "none",
                      boxShadow: "0 10px 28px -6px rgba(99, 102, 241, 0.45)",
                      fontWeight: 700,
                    }}
                  >
                    Launch Workspace (Instant Demo)
                  </Button>
                  <Button size="large" icon={<UserAddOutlined />} onClick={() => navigate(ROUTES.register)}>
                    Create Workspace
                  </Button>
                  <Button size="large" icon={<ArrowRightOutlined />} onClick={() => navigate(ROUTES.login)}>
                    Sign In
                  </Button>
                </>
              )}
            </Space>
          </div>

          <div className="landing-preview">
            <div className="landing-preview-topbar">
              <span />
              <span />
              <span />
            </div>
            <div className="landing-preview-grid">
              <section className="landing-preview-sidebar">
                <div className="landing-preview-badge">UA</div>
                <div className="landing-preview-nav">
                  <span
                    className="active"
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate(isAuthenticated ? ROUTES.dashboard : ROUTES.login)}
                  >
                    Dashboard
                  </span>
                  <span
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate(isAuthenticated ? ROUTES.workflows : ROUTES.login)}
                  >
                    Workflows
                  </span>
                  <span
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate(isAuthenticated ? ROUTES.developer : ROUTES.login)}
                  >
                    Developer
                  </span>
                  <span
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate(isAuthenticated ? ROUTES.reports : ROUTES.login)}
                  >
                    Reports
                  </span>
                </div>
              </section>
              <section className="landing-preview-main">
                <div className="landing-preview-hero">
                  <strong>Execution command center</strong>
                  <span>Monitor healthy automation across isolated customer workspaces.</span>
                </div>
                <div className="landing-preview-stats">
                  <article><em>124</em><span>Workflows</span></article>
                  <article><em>98%</em><span>Success rate</span></article>
                  <article><em>18</em><span>API keys</span></article>
                </div>
                <div className="landing-preview-chart">
                  <div className="bar h1" />
                  <div className="bar h2" />
                  <div className="bar h3" />
                  <div className="bar h4" />
                  <div className="bar h5" />
                  <div className="bar h6" />
                </div>
              </section>
            </div>
          </div>
        </section>

        <section className="landing-band">
          <Row gutter={[18, 18]}>
            {featureCards.map((feature) => (
              <Col xs={24} md={8} key={feature.title}>
                <article className="landing-feature">
                  <div className="landing-feature-icon">{feature.icon}</div>
                  <Typography.Title level={3}>{feature.title}</Typography.Title>
                  <Typography.Paragraph>{feature.copy}</Typography.Paragraph>
                </article>
              </Col>
            ))}
          </Row>
        </section>

        <section className="landing-steps">
          <div className="landing-section-heading">
            <Typography.Title level={2}>How teams ship with it</Typography.Title>
            <Typography.Paragraph>
              From inbound customer events to internal approval chains, the platform gives you the same operational spine
              across product workflows, finance automations, and support playbooks.
            </Typography.Paragraph>
          </div>
          <Row gutter={[18, 18]}>
            {workflowSteps.map((step, index) => (
              <Col xs={24} md={8} key={step.title}>
                <article className="landing-step">
                  <span className="landing-step-index">0{index + 1}</span>
                  <Typography.Title level={3}>{step.title}</Typography.Title>
                  <Typography.Paragraph>{step.copy}</Typography.Paragraph>
                </article>
              </Col>
            ))}
          </Row>
        </section>

        <section className="landing-proof">
          <div className="landing-proof-copy">
            <Typography.Title level={2}>Built for operators, developers, and admins together</Typography.Title>
            <div className="landing-proof-list">
              <div><CheckCircleOutlined /> Quartz scheduling, webhook URLs, and public trigger APIs</div>
              <div><CheckCircleOutlined /> Command palette, credentials vault, audit logs, and approvals</div>
              <div><CheckCircleOutlined /> ReactFlow workflow design with testing, import/export, and autosave</div>
              <div><CheckCircleOutlined /> Tenant-aware execution history, health checks, and workspace management</div>
            </div>
          </div>
          <div className="landing-proof-metrics">
            <article>
              <LineChartOutlined />
              <strong>Observability first</strong>
              <span>Health, trends, logs, and outcomes stay visible while workflows evolve.</span>
            </article>
            <article>
              <KeyOutlined />
              <strong>Secure by default</strong>
              <span>Role-scoped access, API keys, and isolated organizations are already part of the system.</span>
            </article>
          </div>
        </section>

        <section className="landing-cta">
          <Typography.Title level={2}>Ready to turn internal scripts into a real automation product?</Typography.Title>
          <Typography.Paragraph>
            Stand up a workspace, build your first flow, and expose secure execution endpoints without stitching five tools together.
          </Typography.Paragraph>
          <Space wrap size={12}>
            {isAuthenticated ? (
              <Button
                type="primary"
                size="large"
                icon={<DashboardOutlined />}
                onClick={() => navigate(ROUTES.dashboard)}
                style={{
                  background: "linear-gradient(135deg, #6366f1, #06b6d4)",
                  border: "none",
                  fontWeight: 700,
                }}
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button
                  type="primary"
                  size="large"
                  icon={<RocketOutlined />}
                  onClick={() => navigate(ROUTES.login + "?demo=true")}
                  style={{
                    background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                    border: "none",
                    fontWeight: 700,
                  }}
                >
                  Launch Workspace (Instant Demo)
                </Button>
                <Button size="large" onClick={() => navigate(ROUTES.register)}>
                  Create Workspace
                </Button>
                <Button size="large" onClick={() => navigate(ROUTES.login)}>
                  Sign In
                </Button>
              </>
            )}
          </Space>
        </section>
      </main>
    </Layout>
  );
}
