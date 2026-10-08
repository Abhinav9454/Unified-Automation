import {
  CheckCircleFilled,
  CreditCardOutlined,
  DownloadOutlined,
  FileTextOutlined,
  HistoryOutlined,
  LockOutlined,
  RocketOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Divider,
  Modal,
  Progress,
  Row,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";

const PLANS = [
  {
    key: "free",
    name: "Developer Starter",
    badge: "Free Forever",
    price: "$0",
    period: "/month",
    description: "Ideal for individual developers prototyping automated workflows.",
    features: [
      "1,000 monthly executions",
      "5 active workflows",
      "Standard Webhook triggers",
      "Community support",
      "7-day execution logs retention",
      "Basic AI nodes (Gemini Flash)",
    ],
    current: false,
    cta: "Downgrade",
    highlight: false,
  },
  {
    key: "pro",
    name: "Team Pro",
    badge: "Most Popular",
    price: "$49",
    period: "/month",
    description: "Designed for high-velocity teams running critical production automations.",
    features: [
      "50,000 monthly executions",
      "Unlimited active workflows",
      "Quartz Cron triggers & Webhooks",
      "Encrypted AES-GCM Credentials Vault",
      "90-day audit & execution logs",
      "Full AI node pipeline with prompt chaining",
      "Priority execution queue",
      "Email & Slack alerts",
    ],
    current: true,
    cta: "Current Plan",
    highlight: true,
  },
  {
    key: "enterprise",
    name: "Enterprise Dedicated",
    badge: "Scale & Security",
    price: "$299",
    period: "/month",
    description: "Enterprise compliance, multi-tenant controls, and dedicated execution capacity.",
    features: [
      "Unlimited executions & parallel workers",
      "Dedicated runner cluster",
      "99.95% uptime SLA",
      "Custom SAML SSO & RBAC policies",
      "1-year compliance audit logs",
      "Dedicated account engineer & 24/7 SLA",
      "Custom tool integrations & plugins",
    ],
    current: false,
    cta: "Contact Sales",
    highlight: false,
  },
];

const INVOICES = [
  {
    id: "INV-2026-004",
    date: "Oct 01, 2026",
    plan: "Team Pro Monthly",
    amount: "$49.00",
    status: "PAID",
  },
  {
    id: "INV-2026-003",
    date: "Sep 01, 2026",
    plan: "Team Pro Monthly",
    amount: "$49.00",
    status: "PAID",
  },
  {
    id: "INV-2026-002",
    date: "Aug 01, 2026",
    plan: "Team Pro Monthly",
    amount: "$49.00",
    status: "PAID",
  },
];

export default function Billing() {
  const { user } = useAuth();
  const [selectedPlanModal, setSelectedPlanModal] = useState<string | null>(null);

  const handleDownloadInvoice = (invoiceId: string) => {
    message.success(`Receipt for ${invoiceId} generated and downloaded.`);
  };

  return (
    <div className="billing-page-shell" style={{ maxWidth: 1280, margin: "0 auto", paddingBottom: 48 }}>
      {/* Hero Header */}
      <div className="page-header-block" style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          <div>
            <span className="saas-kicker" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <RocketOutlined style={{ color: "var(--color-primary, #0f766e)" }} />
              Workspace Tier & Usage
            </span>
            <Typography.Title level={2} style={{ margin: "4px 0 6px 0", letterSpacing: "-0.5px" }}>
              Subscription & Quota Management
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ margin: 0, fontSize: 14 }}>
              Manage plan allocations, inspect resource consumption meters, and download compliance invoices.
            </Typography.Paragraph>
          </div>
          <Space>
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              size="large"
              onClick={() => setSelectedPlanModal("enterprise")}
            >
              Upgrade Capacity
            </Button>
          </Space>
        </div>
      </div>

      {/* Current Plan Overview Card */}
      <Card
        className="glass-card"
        style={{
          marginBottom: 24,
          borderRadius: 16,
          background: "linear-gradient(135deg, rgba(15, 118, 110, 0.08) 0%, rgba(6, 182, 212, 0.04) 100%)",
          border: "1px solid rgba(15, 118, 110, 0.2)",
        }}
      >
        <Row gutter={[24, 24]} align="middle">
          <Col xs={24} md={8}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: "linear-gradient(135deg, #0f766e, #14b8a6)",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  fontSize: 24,
                  boxShadow: "0 8px 20px rgba(15, 118, 110, 0.3)",
                }}
              >
                <RocketOutlined />
              </div>
              <div>
                <Space>
                  <Typography.Title level={4} style={{ margin: 0 }}>Team Pro Active</Typography.Title>
                  <Tag color="success" icon={<CheckCircleFilled />}>Active</Tag>
                </Space>
                <Typography.Text type="secondary" style={{ display: "block", fontSize: 13, marginTop: 2 }}>
                  Renews on Nov 01, 2026 • Workspace: {user?.organizationName || "Platform"}
                </Typography.Text>
              </div>
            </div>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <CreditCardOutlined style={{ fontSize: 28, color: "var(--color-primary, #0f766e)" }} />
              <div>
                <Typography.Text strong style={{ display: "block" }}>Mastercard ending in 8842</Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>Expires 09/2029 • Default payment method</Typography.Text>
              </div>
            </div>
          </Col>
          <Col xs={24} sm={12} md={8} style={{ textAlign: "right" }}>
            <Button onClick={() => message.info("Payment method modal opened.")}>
              Update Payment Method
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Live Usage Consumption Meters */}
      <Typography.Title level={4} style={{ marginBottom: 16 }}>
        Resource Consumption Meters (Current Cycle)
      </Typography.Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 32 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card" style={{ borderRadius: 14 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase" }}>
              Monthly Executions
            </Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 8px 0" }}>
              1,842 <span style={{ fontSize: 14, fontWeight: 400, color: "#64748b" }}>/ 50,000</span>
            </Typography.Title>
            <Progress percent={3.7} strokeColor="#0f766e" showInfo={false} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 8, color: "#64748b" }}>
              <span>48,158 remaining</span>
              <span>4% used</span>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card" style={{ borderRadius: 14 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase" }}>
              Active Workflows
            </Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 8px 0" }}>
              8 <span style={{ fontSize: 14, fontWeight: 400, color: "#64748b" }}>/ Unlimited</span>
            </Typography.Title>
            <Progress percent={16} strokeColor="#06b6d4" showInfo={false} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 8, color: "#64748b" }}>
              <span>High availability ready</span>
              <span>Healthy</span>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card" style={{ borderRadius: 14 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase" }}>
              API Trigger Calls
            </Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 8px 0" }}>
              14,290 <span style={{ fontSize: 14, fontWeight: 400, color: "#64748b" }}>/ 100,000</span>
            </Typography.Title>
            <Progress percent={14.3} strokeColor="#8b5cf6" showInfo={false} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 8, color: "#64748b" }}>
              <span>Average latency 42ms</span>
              <span>14% used</span>
            </div>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="metric-card" style={{ borderRadius: 14 }}>
            <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase" }}>
              Vault Secrets Storage
            </Typography.Text>
            <Typography.Title level={3} style={{ margin: "6px 0 8px 0" }}>
              12 <span style={{ fontSize: 14, fontWeight: 400, color: "#64748b" }}>/ 250</span>
            </Typography.Title>
            <Progress percent={4.8} strokeColor="#10b981" showInfo={false} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 8, color: "#64748b" }}>
              <span>AES-256-GCM Encrypted</span>
              <span>5% used</span>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Subscription Tier Cards */}
      <Typography.Title level={4} style={{ marginBottom: 16 }}>
        Available Workspace Tiers
      </Typography.Title>
      <Row gutter={[20, 20]} style={{ marginBottom: 36 }}>
        {PLANS.map((plan) => (
          <Col xs={24} md={8} key={plan.key}>
            <Card
              className="glass-card"
              style={{
                borderRadius: 16,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                position: "relative",
                border: plan.highlight
                  ? "2px solid #0f766e"
                  : "1px solid rgba(148, 163, 184, 0.2)",
                boxShadow: plan.highlight
                  ? "0 14px 34px rgba(15, 118, 110, 0.16)"
                  : undefined,
              }}
              bodyStyle={{ display: "flex", flexDirection: "column", height: "100%", padding: 24 }}
            >
              {plan.highlight ? (
                <div
                  style={{
                    position: "absolute",
                    top: -12,
                    right: 24,
                    background: "linear-gradient(135deg, #0f766e, #14b8a6)",
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    padding: "3px 12px",
                    borderRadius: 999,
                    boxShadow: "0 4px 12px rgba(15, 118, 110, 0.3)",
                  }}
                >
                  {plan.badge}
                </div>
              ) : null}

              <div style={{ marginBottom: 18 }}>
                <Typography.Title level={4} style={{ margin: "0 0 6px 0" }}>
                  {plan.name}
                </Typography.Title>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 8 }}>
                  <span style={{ fontSize: 36, fontWeight: 800, color: "var(--color-text, #102a43)" }}>
                    {plan.price}
                  </span>
                  <span style={{ color: "#64748b", fontSize: 14 }}>{plan.period}</span>
                </div>
                <Typography.Paragraph type="secondary" style={{ fontSize: 13, minHeight: 40, margin: 0 }}>
                  {plan.description}
                </Typography.Paragraph>
              </div>

              <Divider style={{ margin: "12px 0 16px 0" }} />

              <div style={{ flex: 1, marginBottom: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {plan.features.map((feature, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13 }}>
                      <CheckCircleFilled style={{ color: "#0f766e", marginTop: 3 }} />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Button
                type={plan.highlight ? "primary" : "default"}
                size="large"
                block
                disabled={plan.current}
                onClick={() => setSelectedPlanModal(plan.key)}
                style={{ borderRadius: 10 }}
              >
                {plan.current ? "Current Plan" : plan.cta}
              </Button>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Invoice History Table */}
      <Card
        className="glass-card"
        style={{ borderRadius: 16 }}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <FileTextOutlined style={{ color: "var(--color-primary, #0f766e)" }} />
            <span>Billing History & Tax Receipts</span>
          </div>
        }
      >
        <Table
          dataSource={INVOICES}
          rowKey="id"
          pagination={false}
          columns={[
            {
              title: "Invoice ID",
              dataIndex: "id",
              render: (id) => <strong style={{ color: "var(--color-primary, #0f766e)" }}>{id}</strong>,
            },
            {
              title: "Billing Period",
              dataIndex: "date",
            },
            {
              title: "Plan",
              dataIndex: "plan",
            },
            {
              title: "Amount",
              dataIndex: "amount",
              render: (amount) => <strong>{amount}</strong>,
            },
            {
              title: "Status",
              dataIndex: "status",
              render: (status) => <Tag color="green">{status}</Tag>,
            },
            {
              title: "Receipt",
              key: "action",
              render: (_, record) => (
                <Button
                  size="small"
                  icon={<DownloadOutlined />}
                  onClick={() => handleDownloadInvoice(record.id)}
                >
                  Download PDF
                </Button>
              ),
            },
          ]}
        />
      </Card>

      {/* Upgrade Confirmation Modal */}
      <Modal
        open={Boolean(selectedPlanModal)}
        onCancel={() => setSelectedPlanModal(null)}
        title="Upgrade Workspace Plan"
        footer={[
          <Button key="cancel" onClick={() => setSelectedPlanModal(null)}>Cancel</Button>,
          <Button
            key="confirm"
            type="primary"
            onClick={() => {
              message.success("Plan request submitted! Our enterprise specialist will connect shortly.");
              setSelectedPlanModal(null);
            }}
          >
            Confirm Request
          </Button>,
        ]}
      >
        <Typography.Paragraph>
          You are requesting an upgrade for your workspace <strong>{user?.organizationName || "Platform"}</strong>.
          Dedicated compute workers and tailored enterprise quotas will be allocated immediately.
        </Typography.Paragraph>
        <Alert
          type="info"
          showIcon
          message="Zero Downtime Transition"
          description="Your active workflows and Quartz schedules will continue executing without interruption."
        />
      </Modal>
    </div>
  );
}
