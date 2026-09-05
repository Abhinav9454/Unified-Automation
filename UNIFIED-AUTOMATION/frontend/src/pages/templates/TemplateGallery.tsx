import { ApiOutlined, BellOutlined, CloudServerOutlined, MailOutlined, PlayCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Card, Col, Row, Space, Tag, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import { useCreateWorkflowMutation } from "../../services/workflowService";
import type { WorkflowFormValues } from "../../types/workflow";

type AutomationTemplate = {
  key: string;
  title: string;
  category: string;
  description: string;
  icon: JSX.Element;
  tags: string[];
  definition: object;
};

const templates: AutomationTemplate[] = [
  {
    key: "lead-to-customer",
    title: "Lead Capture to Customer Onboarding",
    category: "SaaS Growth",
    description: "Receive a lead webhook, enrich the payload, send a welcome email, and create onboarding tasks.",
    icon: <ApiOutlined />,
    tags: ["Webhook", "Email", "CRM"],
    definition: {
      nodes: [
        { id: "lead-webhook", position: { x: 80, y: 120 }, data: { label: "Lead Webhook", type: "HTTP", config: JSON.stringify({ endpoint: "/public/leads", method: "POST" }, null, 2) }, type: "input" },
        { id: "enrich-lead", position: { x: 330, y: 120 }, data: { label: "Enrich Lead", type: "SCRIPT" } },
        { id: "welcome-email", position: { x: 590, y: 120 }, data: { label: "Welcome Email", type: "EMAIL", config: JSON.stringify({ to: "{{lead.email}}", template: "welcome-onboarding" }, null, 2) } },
      ],
      edges: [
        { id: "lead-webhook-enrich-lead", source: "lead-webhook", target: "enrich-lead" },
        { id: "enrich-lead-welcome-email", source: "enrich-lead", target: "welcome-email" },
      ],
    },
  },
  {
    key: "incident-response",
    title: "Incident Response Automation",
    category: "Platform Ops",
    description: "Accept monitoring alerts, run a triage script, and send escalation messages to the right team.",
    icon: <CloudServerOutlined />,
    tags: ["Ops", "SLA", "Monitoring"],
    definition: {
      nodes: [
        { id: "monitor-alert", position: { x: 80, y: 120 }, data: { label: "Monitor Alert", type: "HTTP", config: JSON.stringify({ endpoint: "/public/incidents", method: "POST" }, null, 2) }, type: "input" },
        { id: "triage", position: { x: 330, y: 120 }, data: { label: "Triage Script", type: "SCRIPT" } },
        { id: "escalate", position: { x: 590, y: 120 }, data: { label: "Escalate Team", type: "EMAIL", config: JSON.stringify({ to: "ops@example.com", template: "incident-escalation" }, null, 2) } },
      ],
      edges: [
        { id: "monitor-alert-triage", source: "monitor-alert", target: "triage" },
        { id: "triage-escalate", source: "triage", target: "escalate" },
      ],
    },
  },
  {
    key: "monthly-report",
    title: "Client Usage Report",
    category: "Customer Success",
    description: "Collect account usage data, format a customer success summary, and email the report to stakeholders.",
    icon: <MailOutlined />,
    tags: ["Report", "Customer", "Email"],
    definition: {
      nodes: [
        { id: "usage-fetch", position: { x: 80, y: 120 }, data: { label: "Fetch Usage", type: "HTTP", config: JSON.stringify({ url: "https://api.example.com/usage", method: "GET" }, null, 2) }, type: "input" },
        { id: "format-report", position: { x: 330, y: 120 }, data: { label: "Format Report", type: "SCRIPT" } },
        { id: "send-report", position: { x: 590, y: 120 }, data: { label: "Send Report", type: "EMAIL", config: JSON.stringify({ to: "{{account.ownerEmail}}", template: "monthly-usage-report" }, null, 2) } },
      ],
      edges: [
        { id: "usage-fetch-format-report", source: "usage-fetch", target: "format-report" },
        { id: "format-report-send-report", source: "format-report", target: "send-report" },
      ],
    },
  },
];

export default function TemplateGallery() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [createWorkflow, { isLoading }] = useCreateWorkflowMutation();

  const useTemplate = async (template: AutomationTemplate) => {
    try {
      const payload: WorkflowFormValues = {
        name: template.title,
        description: template.description,
        status: "DRAFT",
        definition: JSON.stringify(template.definition, null, 2),
      };
      const response = await createWorkflow(payload).unwrap();
      message.success("Template installed as a draft workflow");
      navigate(`/workflows/${response.data.id}/edit`);
    } catch {
      message.error("Template could not be installed. Please sign in again or check your access.");
    }
  };

  return (
    <div>
      <div className="saas-hero">
        <span className="saas-kicker">Launch faster</span>
        <Typography.Title level={1} className="saas-hero-title">Automation templates for SaaS teams</Typography.Title>
        <Typography.Paragraph className="saas-hero-copy">
          Start with proven workflows for onboarding, incident response, and customer reporting. Install any template as an editable draft.
        </Typography.Paragraph>
        <div className="saas-hero-actions">
          <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate("/workflows/new")}>Blank Workflow</Button>
          <Button size="large" icon={<PlayCircleOutlined />} onClick={() => navigate("/developer")}>API Trigger Guide</Button>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        {templates.map((template) => (
          <Col xs={24} md={12} xl={6} key={template.key}>
            <Card className="template-card">
              <div className="template-icon">{template.icon}</div>
              <Typography.Text type="secondary">{template.category}</Typography.Text>
              <Typography.Title level={4}>{template.title}</Typography.Title>
              <Typography.Paragraph>{template.description}</Typography.Paragraph>
              <Space wrap style={{ marginBottom: 18 }}>
                {template.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}
              </Space>
              <Button block type="primary" loading={isLoading} onClick={() => useTemplate(template)}>
                Use Template
              </Button>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}
