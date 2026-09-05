import { ApiOutlined, CopyOutlined, KeyOutlined, RocketOutlined } from "@ant-design/icons";
import { App, Button, Card, Col, Row, Select, Space, Statistic, Steps, Tag, Typography } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWorkflowExecutionSocket } from "../../hooks/useWorkflowExecutionSocket";
import { useGetWorkflowsQuery } from "../../services/workflowService";
import type { Workflow, WorkflowExecutionEvent } from "../../types/workflow";
import { ROUTES } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatters";

export default function DeveloperConsole() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { data: workflows } = useGetWorkflowsQuery();
  const { connect, disconnect } = useWorkflowExecutionSocket();
  const workflowOptions = useMemo(
    () => (workflows?.data ?? []).map((workflow) => ({ label: workflow.name, value: workflow.id })),
    [workflows],
  );
  const [workflowId, setWorkflowId] = useState<number | undefined>(workflowOptions[0]?.value);
  const [connectionState, setConnectionState] = useState<"idle" | "listening">("idle");
  const [liveEvents, setLiveEvents] = useState<WorkflowExecutionEvent[]>([]);
  const configuredApiUrl = import.meta.env.VITE_API_URL as string | undefined;
  const baseUrl = useMemo(() => {
    if (configuredApiUrl) {
      return configuredApiUrl.replace(/\/api$/, "");
    }
    return window.location.origin;
  }, [configuredApiUrl]);
  const endpoint = `${baseUrl}/api/public/workflows/${workflowId ?? "{workflowId}"}/execute`;
  const selectedWorkflow = useMemo(
    () => (workflows?.data ?? []).find((workflow) => workflow.id === workflowId),
    [workflowId, workflows],
  );

  const samplePayload = useMemo(() => buildWorkflowPayload(selectedWorkflow), [selectedWorkflow]);
  const curl = `curl -X POST ${endpoint} \\\n  -H "X-API-Key: ua_live_your_key_here" \\\n  -H "Content-Type: application/json"`;
  const curlWithPayload = `${curl} \\\n  -d '${JSON.stringify(samplePayload, null, 2)}'`;

  useEffect(() => {
    if (!workflowId && workflowOptions.length) {
      setWorkflowId(workflowOptions[0].value);
    }
  }, [workflowId, workflowOptions]);

  useEffect(() => {
    if (!workflowId) {
      setConnectionState("idle");
      setLiveEvents([]);
      disconnect();
      return;
    }

    setConnectionState("listening");
    setLiveEvents([]);
    const dispose = connect(workflowId, (event) => {
      setLiveEvents((current) => [event, ...current].slice(0, 12));
    });

    return () => {
      setConnectionState("idle");
      dispose();
    };
  }, [connect, disconnect, workflowId]);

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    message.success("Copied");
  };

  return (
    <div>
      <div className="saas-hero">
        <span className="saas-kicker">Developer console</span>
        <Typography.Title level={1} className="saas-hero-title">Turn your workflows into product APIs</Typography.Title>
        <Typography.Paragraph className="saas-hero-copy">
          Use API keys to trigger automations from your SaaS app, customer portal, CRON jobs, backend services, or third-party tools.
        </Typography.Paragraph>
        <div className="saas-hero-actions">
          <Button type="primary" size="large" icon={<KeyOutlined />} onClick={() => navigate(ROUTES.adminApiKeys)}>Manage API Keys</Button>
          <Button size="large" icon={<ApiOutlined />} onClick={() => window.open("/api/swagger-ui.html", "_blank")}>Swagger Docs</Button>
        </div>
      </div>

      <Row gutter={[16, 16]} className="console-metric-row">
        <Col xs={24} md={8}>
          <Card className="metric-card console-stat-card">
            <Statistic title="Workflows ready" value={workflowOptions.length} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card console-stat-card">
            <Statistic title="Socket state" value={connectionState === "listening" && workflowId ? "Live" : "Idle"} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card console-stat-card">
            <Statistic title="Buffered events" value={liveEvents.length} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card className="ops-card console-card" title="API Trigger Builder">
            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              <Typography.Text type="secondary">Choose a workflow to generate the execution endpoint.</Typography.Text>
              <Select
                allowClear
                placeholder="Select workflow"
                options={workflowOptions}
                value={workflowId}
                onChange={setWorkflowId}
                style={{ width: "100%" }}
              />
              <div className="console-code-head">
                <Tag color="blue">POST</Tag>
                <Typography.Text type="secondary">{endpoint}</Typography.Text>
              </div>
              <pre className="code-sample">{curlWithPayload}</pre>
              <Space wrap>
                <Button icon={<CopyOutlined />} onClick={() => copy(curlWithPayload)}>Copy cURL</Button>
                <Button icon={<RocketOutlined />} onClick={() => navigate(ROUTES.templates)}>Start From Template</Button>
              </Space>
            </Space>
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card className="ops-card console-card" title="SaaS Automation Launch Flow">
            <Steps
              direction="vertical"
              current={workflowOptions.length ? 2 : 0}
              items={[
                { title: "Create company workspace", description: "Each client/company gets isolated users, workflows, and keys." },
                { title: "Install workflow template", description: "Use templates or build a custom DAG in the visual designer." },
                { title: "Generate API key", description: "Expose secure workflow triggers using the X-API-Key header." },
                { title: "Monitor execution logs", description: "Track success, failure, timing, and task-level output." },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card
            className="ops-card console-card"
            title="Live Execution Log"
            extra={
              <Space>
                <Tag color={connectionState === "listening" && workflowId ? "green" : "default"}>
                  {connectionState === "listening" && workflowId ? "Listening" : "Select workflow"}
                </Tag>
                <Button size="small" onClick={() => setLiveEvents([])}>
                  Clear
                </Button>
              </Space>
            }
          >
            {workflowId ? (
              liveEvents.length ? (
                <div className="live-log-list">
                  {liveEvents.map((event, index) => (
                    <div className={`live-log-item status-${event.status.toLowerCase()}`} key={`${event.timestamp}-${event.taskId ?? "workflow"}-${index}`}>
                      <div className="live-log-meta">
                        <strong>{event.taskName ?? "Workflow"}</strong>
                        <Tag color={event.status === "SUCCESS" ? "green" : event.status === "FAILED" ? "red" : event.status === "RUNNING" ? "blue" : "gold"}>
                          {event.status}
                        </Tag>
                      </div>
                      <Typography.Paragraph style={{ marginBottom: 6 }}>
                        {event.message}
                      </Typography.Paragraph>
                      <Typography.Text type="secondary">{formatDateTime(event.timestamp)}</Typography.Text>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="live-log-empty">
                  <Typography.Text type="secondary">
                    Listening for workflow events. Run this workflow and live execution updates will appear here.
                  </Typography.Text>
                </div>
              )
            ) : (
              <div className="live-log-empty">
                <Typography.Text type="secondary">
                  Select a workflow to subscribe to its live execution stream.
                </Typography.Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} md={8}>
          <Card className="metric-card console-detail-card"><Typography.Title level={4}>Product Backend</Typography.Title><Typography.Paragraph>Trigger workflows directly from your SaaS backend when users sign up, change account settings, or request reports.</Typography.Paragraph></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card console-detail-card"><Typography.Title level={4}>Client Portals</Typography.Title><Typography.Paragraph>Let client portals call your public automation endpoint while keeping tenant data isolated through API keys.</Typography.Paragraph></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card console-detail-card"><Typography.Title level={4}>Internal Ops</Typography.Title><Typography.Paragraph>Run support, incident, reporting, and onboarding automations without hand-written scripts everywhere.</Typography.Paragraph></Card>
        </Col>
      </Row>
    </div>
  );
}

function buildWorkflowPayload(workflow?: Workflow) {
  const basePayload: Record<string, unknown> = {
    event: "workflow.triggered",
    status: "success",
    items: [{ id: "item_1" }],
  };

  if (!workflow?.definition) {
    return basePayload;
  }

  try {
    const parsed = JSON.parse(workflow.definition) as {
      nodes?: Array<{ data?: { type?: string; config?: string } }>;
    };
    const nodes = parsed.nodes ?? [];

    for (const node of nodes) {
      const type = node.data?.type;
      const config = parseConfig(node.data?.config);
      if (type === "EMAIL") {
        basePayload.email = config.to ?? "customer@example.com";
      }
      if (type === "CONDITION" && typeof config.path === "string") {
        basePayload[config.path] = config.equals ?? "success";
      }
      if (type === "LOOP" && typeof config.itemsPath === "string") {
        basePayload[config.itemsPath] = [{ id: "item_1" }, { id: "item_2" }];
      }
      if (type === "HTTP" && typeof config.body === "string") {
        try {
          const httpBody = JSON.parse(config.body);
          Object.assign(basePayload, httpBody);
        } catch {
          basePayload.payload = config.body;
        }
      }
      if (type === "APPROVAL") {
        basePayload.approverEmail = config.approverEmail ?? "manager@example.com";
      }
    }
  } catch {
    return basePayload;
  }

  return basePayload;
}

function parseConfig(rawConfig?: string) {
  if (!rawConfig) {
    return {} as Record<string, unknown>;
  }
  try {
    const parsed = JSON.parse(rawConfig);
    return parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
}
