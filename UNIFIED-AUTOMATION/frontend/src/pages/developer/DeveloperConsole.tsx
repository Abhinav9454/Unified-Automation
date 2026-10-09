import {
  ApiOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CodeOutlined,
  CopyOutlined,
  ExclamationCircleOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  HistoryOutlined,
  KeyOutlined,
  PlayCircleOutlined,
  RedoOutlined,
  RocketOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Badge,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Input,
  Radio,
  Row,
  Select,
  Space,
  Statistic,
  Steps,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useWorkflowExecutionSocket } from "../../hooks/useWorkflowExecutionSocket";
import {
  useGetWorkflowWebhookQuery,
  useGetWorkflowsQuery,
  useSimulateWebhookMutation,
} from "../../services/workflowService";
import type { FieldMappingRule, Workflow, WorkflowExecutionEvent } from "../../types/workflow";
import { FieldMappingEditor } from "../../components/workflow/FieldMappingEditor";
import { ROUTES } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatters";

const PAYLOAD_PRESETS: Record<string, { label: string; payload: Record<string, unknown> }> = {
  support_ticket: {
    label: "Customer Support Ticket",
    payload: {
      ticketId: "TCK-4819",
      customerName: "Elena Vance",
      email: "elena@blackmesa.org",
      urgency: "HIGH",
      sentiment: "Frustrated",
      keyIssue: "SSO authentication loops failing for APAC enterprise region",
      suggestedResolution: "Escalate to identity engineers and provide temporary bypass token",
    },
  },
  github_pr: {
    label: "GitHub Pull Request & CI Event",
    payload: {
      action: "opened",
      repository: {
        name: "enterprise-backend",
        full_name: "acme/enterprise-backend",
        stars: 1280,
      },
      pull_request: {
        title: "feat: HMAC Webhook Signature Gateway",
        author: "dev-ninja",
        branch: "feat/webhook-security",
      },
      conclusion: "failure",
    },
  },
  ecommerce_order: {
    label: "E-Commerce Stripe Order Completed",
    payload: {
      eventId: "evt_3N8x7fLkd9w0",
      event: "order.completed",
      totalGross: 189.5,
      currency: "USD",
      orderCount: 1,
      customer: {
        name: "Marcus Aurelius",
        email: "marcus@philosophy.co",
      },
      items: [
        { sku: "BOOK-STOIC-01", name: "Meditations Hardcover", price: 49.5 },
        { sku: "SUB-PREMIUM-1Y", name: "Annual Platform Pass", price: 140.0 },
      ],
    },
  },
  server_heartbeat: {
    label: "Server Health & Uptime Probe",
    payload: {
      service: "core-api-gateway",
      environment: "production",
      status: "UP",
      uptimePercent: 99.98,
      memoryUsageMb: 512,
      p99LatencyMs: 42,
    },
  },
  custom: {
    label: "Custom JSON Payload",
    payload: {
      message: "Custom test payload for Unified Automation",
      timestamp: new Date().toISOString(),
      active: true,
    },
  },
};

interface SimulationHistoryItem {
  id: string;
  timestamp: string;
  workflowId: number;
  workflowName: string;
  securityMode: string;
  status: string;
  durationMs: number;
  executionId?: number | null;
  payloadSnippet: string;
}

export default function DeveloperConsole() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const initialWorkflowId = searchParams.get("workflowId") ? Number(searchParams.get("workflowId")) : undefined;

  const { message } = App.useApp();
  const { data: workflows } = useGetWorkflowsQuery();
  const { connect, disconnect } = useWorkflowExecutionSocket();

  const workflowOptions = useMemo(
    () => (workflows?.data ?? []).map((workflow) => ({ label: workflow.name, value: workflow.id })),
    [workflows]
  );

  const [workflowId, setWorkflowId] = useState<number | undefined>(initialWorkflowId || workflowOptions[0]?.value);
  const [activeTab, setActiveTab] = useState<string>("simulator");

  // Webhook Simulator State
  const { data: webhookData, isFetching: loadingWebhook } = useGetWorkflowWebhookQuery(workflowId!, {
    skip: !workflowId,
  });
  const [simulateWebhook, { isLoading: simulating }] = useSimulateWebhookMutation();

  const [selectedPreset, setSelectedPreset] = useState<string>("support_ticket");
  const [payloadJson, setPayloadJson] = useState<string>(
    JSON.stringify(PAYLOAD_PRESETS.support_ticket.payload, null, 2)
  );
  const [securityMode, setSecurityMode] = useState<"valid" | "invalid_signature" | "expired_timestamp" | "bypass">(
    "valid"
  );
  const [revealSecret, setRevealSecret] = useState(false);
  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [codeSnippetTab, setCodeSnippetTab] = useState<"curl" | "node" | "python">("curl");
  const [history, setHistory] = useState<SimulationHistoryItem[]>([]);

  const [connectionState, setConnectionState] = useState<"idle" | "listening">("idle");
  const [liveEvents, setLiveEvents] = useState<WorkflowExecutionEvent[]>([]);
  const [devRules, setDevRules] = useState<FieldMappingRule[]>([
    { sourcePath: "customer.email", targetField: "recipientEmail", defaultValue: "guest@example.com" },
    { sourcePath: "amount", targetField: "orderTotal", defaultValue: "0" },
    { sourcePath: "event", targetField: "eventType" },
  ]);

  const configuredApiUrl = import.meta.env.VITE_API_URL as string | undefined;
  const baseUrl = useMemo(() => {
    if (configuredApiUrl) {
      return configuredApiUrl.replace(/\/api$/, "");
    }
    return window.location.origin;
  }, [configuredApiUrl]);

  const publicEndpoint = `${baseUrl}/api/public/workflows/${workflowId ?? "{workflowId}"}/execute`;
  const liveWebhookUrl = webhookData?.data?.url || `${baseUrl}/api/hooks/${webhookData?.data?.token ?? "{token}"}`;

  const selectedWorkflow = useMemo(
    () => (workflows?.data ?? []).find((workflow) => workflow.id === workflowId),
    [workflowId, workflows]
  );

  useEffect(() => {
    if (!workflowId && workflowOptions.length) {
      setWorkflowId(workflowOptions[0].value);
    }
  }, [workflowId, workflowOptions]);

  // Live WebSocket listener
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
      setLiveEvents((current) => [event, ...current].slice(0, 15));
    });

    return () => {
      setConnectionState("idle");
      dispose();
    };
  }, [connect, disconnect, workflowId]);

  const copy = async (value: string, label = "Copied to clipboard") => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        message.success(label);
        return;
      }
    } catch {
      // Fallback to execCommand if clipboard API is blocked or restricted
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      message.success(label);
    } catch {
      message.info("Copied to clipboard");
    }
  };

  const handleSelectPreset = (key: string) => {
    setSelectedPreset(key);
    if (PAYLOAD_PRESETS[key]) {
      setPayloadJson(JSON.stringify(PAYLOAD_PRESETS[key].payload, null, 2));
    }
  };

  const handleRunSimulation = async () => {
    if (!workflowId) {
      message.warning("Please select a workflow first");
      return;
    }

    try {
      let parsedPayload: unknown;
      try {
        parsedPayload = JSON.parse(payloadJson);
      } catch {
        message.error("Invalid JSON payload. Please fix syntax errors before sending.");
        return;
      }

      let signatureOverride: string | undefined = undefined;
      let timestampOverride: string | undefined = undefined;
      let bypassSignature = false;

      if (securityMode === "invalid_signature") {
        signatureOverride = "corrupted_invalid_signature_hash_00000000";
      } else if (securityMode === "expired_timestamp") {
        // Send a timestamp from 15 minutes ago (> 300 seconds max age)
        const expired = Math.floor(Date.now() / 1000) - 900;
        timestampOverride = String(expired);
      } else if (securityMode === "bypass") {
        bypassSignature = true;
      }

      const res = await simulateWebhook({
        id: workflowId,
        payload: parsedPayload,
        signature: signatureOverride,
        timestamp: timestampOverride,
        bypassSignature,
      }).unwrap();

      setSimulationResult(res.data);

      const historyItem: SimulationHistoryItem = {
        id: `sim_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        workflowId,
        workflowName: selectedWorkflow?.name || `Workflow #${workflowId}`,
        securityMode,
        status: res.data.status,
        durationMs: res.data.durationMs,
        executionId: res.data.executionId,
        payloadSnippet: payloadJson.slice(0, 80).replace(/\s+/g, " "),
      };

      setHistory((prev) => [historyItem, ...prev].slice(0, 10));

      if (res.data.status === "SUCCESS") {
        message.success(`Simulation succeeded (${res.data.durationMs}ms)`);
      } else if (res.data.status === "REJECTED") {
        message.warning(`Security Gateway Rejected: ${res.data.signatureError || res.data.message}`);
      } else {
        message.error(`Execution failed: ${res.data.message}`);
      }
    } catch (err: any) {
      message.error(err?.data?.message || err?.message || "Simulation request failed");
    }
  };

  // Generate dynamic code snippets with current parameters
  const codeSnippets = useMemo(() => {
    const token = webhookData?.data?.token ?? "wh_live_sampletoken";
    const secret = webhookData?.data?.signingSecret ?? "whsec_samplesecret";
    const sigHeader = webhookData?.data?.signatureHeader || "X-UA-Signature";
    const timeHeader = webhookData?.data?.timestampHeader || "X-UA-Timestamp";
    const url = liveWebhookUrl;
    const compactPayload = payloadJson.replace(/\n/g, "").replace(/\s+/g, " ");

    const curl = `curl -X POST "${url}" \\
  -H "Content-Type: application/json" \\
  -H "${sigHeader}: <calculated_hmac_sha256>" \\
  -H "${timeHeader}: $(date +%s)" \\
  -d '${compactPayload}'`;

    const nodeJs = `const crypto = require('crypto');

const secret = '${secret}';
const payload = JSON.stringify(${payloadJson});
const timestamp = Math.floor(Date.now() / 1000).toString();

// Generate HMAC-SHA256 signature
const signature = crypto
  .createHmac('sha256', secret)
  .update(\`\${timestamp}.\${payload}\`)
  .digest('hex');

fetch('${url}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    '${sigHeader}': signature,
    '${timeHeader}': timestamp
  },
  body: payload
})
  .then(res => res.json())
  .then(data => console.log('Webhook result:', data))
  .catch(console.error);`;

    const python = `import hmac
import hashlib
import time
import json
import requests

secret = b"${secret}"
payload_dict = ${payloadJson}
payload = json.dumps(payload_dict)
timestamp = str(int(time.time()))

# Calculate HMAC-SHA256 signature
data_to_sign = f"{timestamp}.{payload}".encode("utf-8")
signature = hmac.new(secret, data_to_sign, hashlib.sha256).hexdigest()

headers = {
    "Content-Type": "application/json",
    "${sigHeader}": signature,
    "${timeHeader}": timestamp
}

response = requests.post("${url}", headers=headers, data=payload)
print("Status Code:", response.status_code)
print("Response:", response.json())`;

    return { curl, nodeJs, python };
  }, [webhookData, liveWebhookUrl, payloadJson]);

  return (
    <div>
      {/* Header Banner */}
      <div className="template-hero">
        <div className="template-hero-badge">
          <ThunderboltOutlined /> Developer Gateway & Webhook Studio
        </div>
        <Typography.Title level={1} className="template-hero-title">
          Webhook Simulator & API Playground
        </Typography.Title>
        <Typography.Paragraph className="template-hero-subtitle">
          Test, simulate, and debug inbound webhook triggers in real time. Validate HMAC-SHA256 signatures,
          simulate replay attacks, verify JSON payloads, and inspect live workflow execution traces.
        </Typography.Paragraph>
        <Space size={14} wrap>
          <Button
            type="primary"
            size="large"
            icon={<KeyOutlined />}
            style={{ borderRadius: 10, background: "#4f46e5" }}
            onClick={() => navigate(isAdmin ? ROUTES.adminApiKeys : ROUTES.credentials)}
          >
            Manage API Keys
          </Button>
          <Button
            size="large"
            icon={<ApiOutlined />}
            className="template-hero-secondary-btn"
            style={{ borderRadius: 10 }}
            onClick={() => window.open("/api/swagger-ui.html", "_blank")}
          >
            Swagger OpenAPI Docs
          </Button>
        </Space>
      </div>

      {/* Workflow Selector Bar */}
      <Card style={{ marginBottom: 20, borderRadius: 14 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={10}>
            <Space direction="vertical" size={2} style={{ width: "100%" }}>
              <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
                ACTIVE WORKFLOW UNDER TEST
              </Typography.Text>
              <Select
                showSearch
                size="large"
                placeholder="Select a workflow to test"
                options={workflowOptions}
                value={workflowId}
                onChange={setWorkflowId}
                style={{ width: "100%" }}
                filterOption={(input, option) =>
                  (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                }
              />
            </Space>
          </Col>
          <Col xs={24} md={14}>
            <Row gutter={[16, 16]}>
              <Col span={8}>
                <Statistic title="Workflow Status" value={selectedWorkflow?.status || "None"} valueStyle={{ fontSize: 16 }} />
              </Col>
              <Col span={8}>
                <Statistic
                  title="Webhook Security"
                  value={webhookData?.data?.active ? "Active" : "Secured"}
                  valueStyle={{ color: "#10b981", fontSize: 16 }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="Execution Stream"
                  value={connectionState === "listening" ? "Connected" : "Idle"}
                  valueStyle={{ color: connectionState === "listening" ? "#6366f1" : "#94a3b8", fontSize: 16 }}
                />
              </Col>
            </Row>
          </Col>
        </Row>
      </Card>

      {/* Main Tabs */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        type="card"
        size="large"
        items={[
          {
            key: "simulator",
            label: (
              <span>
                <ThunderboltOutlined /> Webhook Simulator & Trigger Tester
              </span>
            ),
            children: (
              <div>
                <Row gutter={[20, 20]}>
                  {/* Left Column: Simulator Controls & Payload */}
                  <Col xs={24} lg={13}>
                    {/* Webhook Endpoint Info Card */}
                    <Card
                      title={
                        <Space>
                          <SafetyCertificateOutlined style={{ color: "#4f46e5" }} />
                          <span>Inbound Gateway Endpoint</span>
                        </Space>
                      }
                      style={{ borderRadius: 14, marginBottom: 20 }}
                    >
                      <Space direction="vertical" size={12} style={{ width: "100%" }}>
                        <div>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            PUBLIC WEBHOOK URL (POST)
                          </Typography.Text>
                          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                            <Input
                              value={liveWebhookUrl}
                              readOnly
                              style={{ fontFamily: "monospace", fontSize: 13, background: "#f8fafc" }}
                            />
                            <Button icon={<CopyOutlined />} onClick={() => copy(liveWebhookUrl)}>
                              Copy
                            </Button>
                          </div>
                        </div>

                        <div>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            HMAC SIGNING SECRET
                          </Typography.Text>
                          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                            <Input
                              value={
                                revealSecret
                                  ? webhookData?.data?.signingSecret || "Loading..."
                                  : "••••••••••••••••••••••••••••••••••••••••"
                              }
                              readOnly
                              style={{ fontFamily: "monospace", fontSize: 13, background: "#f8fafc" }}
                            />
                            <Button
                              icon={revealSecret ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                              onClick={() => setRevealSecret(!revealSecret)}
                            >
                              {revealSecret ? "Hide" : "Show"}
                            </Button>
                            <Button
                              icon={<CopyOutlined />}
                              onClick={() => copy(webhookData?.data?.signingSecret || "", "Secret copied")}
                            >
                              Copy
                            </Button>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 12, fontSize: 12, color: "#64748b" }}>
                          <span>
                            Signature Header: <code>{webhookData?.data?.signatureHeader || "X-UA-Signature"}</code>
                          </span>
                          <span>•</span>
                          <span>
                            Timestamp Header: <code>{webhookData?.data?.timestampHeader || "X-UA-Timestamp"}</code>
                          </span>
                        </div>
                      </Space>
                    </Card>

                    {/* Payload Builder Card */}
                    <Card
                      title={
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <Space>
                            <CodeOutlined style={{ color: "#0ea5e9" }} />
                            <span>Payload & Security Simulator</span>
                          </Space>
                          <Button size="small" icon={<RedoOutlined />} onClick={() => handleSelectPreset(selectedPreset)}>
                            Reset Preset
                          </Button>
                        </div>
                      }
                      style={{ borderRadius: 14, marginBottom: 20 }}
                    >
                      <Space direction="vertical" size={16} style={{ width: "100%" }}>
                        {/* Presets */}
                        <div>
                          <Typography.Text strong style={{ display: "block", marginBottom: 6 }}>
                            Payload Preset
                          </Typography.Text>
                          <Select
                            style={{ width: "100%" }}
                            value={selectedPreset}
                            onChange={handleSelectPreset}
                            options={Object.entries(PAYLOAD_PRESETS).map(([key, item]) => ({
                              label: item.label,
                              value: key,
                            }))}
                          />
                        </div>

                        {/* Security Testing Mode */}
                        <div>
                          <Typography.Text strong style={{ display: "block", marginBottom: 6 }}>
                            Signature Verification Test Mode
                          </Typography.Text>
                          <Radio.Group
                            value={securityMode}
                            onChange={(e) => setSecurityMode(e.target.value)}
                            style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8 }}
                          >
                            <Radio value="valid">
                              <Space>
                                <Tag color="green">Valid HMAC</Tag>
                                <span>Sign payload with valid secret & current timestamp (Expect 200 OK)</span>
                              </Space>
                            </Radio>
                            <Radio value="invalid_signature">
                              <Space>
                                <Tag color="red">Corrupted Hash</Tag>
                                <span>Send mismatched signature to test tamper prevention (Expect 400 Bad Request)</span>
                              </Space>
                            </Radio>
                            <Radio value="expired_timestamp">
                              <Space>
                                <Tag color="orange">Expired Timestamp</Tag>
                                <span>Simulate replay attack using timestamp &gt; 5 min old (Expect Expiration Reject)</span>
                              </Space>
                            </Radio>
                            <Radio value="bypass">
                              <Space>
                                <Tag color="blue">Dry Run Direct</Tag>
                                <span>Direct simulation trigger bypassing signature verification</span>
                              </Space>
                            </Radio>
                          </Radio.Group>
                        </div>

                        {/* Payload JSON Editor */}
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                            <Typography.Text strong>Request Body (JSON)</Typography.Text>
                            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                              Available as <code>{"{{input}}"}</code> in workflow nodes
                            </Typography.Text>
                          </div>
                          <Input.TextArea
                            rows={9}
                            value={payloadJson}
                            onChange={(e) => setPayloadJson(e.target.value)}
                            style={{
                              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                              fontSize: 12.5,
                              lineHeight: 1.5,
                              background: "#0f172a",
                              color: "#38bdf8",
                            }}
                          />
                        </div>

                        {/* Execute Button */}
                        <Button
                          type="primary"
                          size="large"
                          block
                          loading={simulating}
                          icon={<SendOutlined />}
                          style={{
                            background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                            height: 48,
                            fontSize: 15,
                            fontWeight: 600,
                            borderRadius: 10,
                          }}
                          onClick={handleRunSimulation}
                        >
                          Send Simulated Webhook Trigger
                        </Button>
                      </Space>
                    </Card>
                  </Col>

                  {/* Right Column: Live Results & Inspection */}
                  <Col xs={24} lg={11}>
                    {/* Live Result Card */}
                    <Card
                      title={
                        <Space>
                          <PlayCircleOutlined style={{ color: "#10b981" }} />
                          <span>Simulation Response & Verification Trace</span>
                        </Space>
                      }
                      style={{ borderRadius: 14, marginBottom: 20 }}
                      extra={
                        simulationResult ? (
                          <Tag
                            color={
                              simulationResult.status === "SUCCESS"
                                ? "green"
                                : simulationResult.status === "REJECTED"
                                ? "red"
                                : "orange"
                            }
                          >
                            {simulationResult.status}
                          </Tag>
                        ) : null
                      }
                    >
                      {!simulationResult ? (
                        <Empty
                          image={Empty.PRESENTED_IMAGE_SIMPLE}
                          description="Click 'Send Simulated Webhook Trigger' to test execution"
                          style={{ padding: "40px 0" }}
                        />
                      ) : (
                        <Space direction="vertical" size={14} style={{ width: "100%" }}>
                          {/* Alert Summary */}
                          <Alert
                            type={
                              simulationResult.status === "SUCCESS"
                                ? "success"
                                : simulationResult.status === "REJECTED"
                                ? "error"
                                : "warning"
                            }
                            showIcon
                            icon={
                              simulationResult.status === "SUCCESS" ? (
                                <CheckCircleOutlined />
                              ) : simulationResult.status === "REJECTED" ? (
                                <CloseCircleOutlined />
                              ) : (
                                <ExclamationCircleOutlined />
                              )
                            }
                            message={
                              simulationResult.status === "SUCCESS"
                                ? "Webhook Verified & Executed Successfully"
                                : simulationResult.status === "REJECTED"
                                ? "Security Gateway Rejected Request"
                                : "Execution Completed with Warnings"
                            }
                            description={simulationResult.message}
                          />

                          {/* Quick Stats Grid */}
                          <Row gutter={[12, 12]}>
                            <Col span={8}>
                              <Card size="small" style={{ background: "#f8fafc", textAlign: "center" }}>
                                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                  Roundtrip
                                </Typography.Text>
                                <Typography.Title level={4} style={{ margin: "2px 0 0" }}>
                                  {simulationResult.durationMs}ms
                                </Typography.Title>
                              </Card>
                            </Col>
                            <Col span={8}>
                              <Card size="small" style={{ background: "#f8fafc", textAlign: "center" }}>
                                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                  Signature Check
                                </Typography.Text>
                                <Typography.Title
                                  level={4}
                                  style={{
                                    margin: "2px 0 0",
                                    color: simulationResult.signatureValid ? "#10b981" : "#ef4444",
                                  }}
                                >
                                  {simulationResult.signatureValid ? "VALID" : "FAILED"}
                                </Typography.Title>
                              </Card>
                            </Col>
                            <Col span={8}>
                              <Card size="small" style={{ background: "#f8fafc", textAlign: "center" }}>
                                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                  Execution ID
                                </Typography.Text>
                                <Typography.Title level={4} style={{ margin: "2px 0 0" }}>
                                  {simulationResult.executionId ? `#${simulationResult.executionId}` : "N/A"}
                                </Typography.Title>
                              </Card>
                            </Col>
                          </Row>

                          {/* Headers sent */}
                          <div>
                            <Typography.Text strong style={{ fontSize: 13 }}>
                              Headers Evaluated:
                            </Typography.Text>
                            <pre
                              className="json-code-box"
                              style={{ marginTop: 4, maxHeight: 110, fontSize: 11.5 }}
                            >
                              {JSON.stringify(simulationResult.headersSent, null, 2)}
                            </pre>
                          </div>

                          {/* Full Response JSON */}
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <Typography.Text strong style={{ fontSize: 13 }}>
                                Full Diagnostic Response:
                              </Typography.Text>
                              <Button
                                size="small"
                                icon={<CopyOutlined />}
                                onClick={() => copy(JSON.stringify(simulationResult, null, 2))}
                              >
                                Copy JSON
                              </Button>
                            </div>
                            <pre
                              className="json-code-box"
                              style={{ marginTop: 4, maxHeight: 180, fontSize: 11.5 }}
                            >
                              {JSON.stringify(simulationResult, null, 2)}
                            </pre>
                          </div>

                          {/* Link to Visual Replay */}
                          {simulationResult.executionId ? (
                            <Button
                              type="default"
                              block
                              icon={<RocketOutlined />}
                              onClick={() => navigate(`/workflows/${workflowId}/execute`)}
                              style={{ marginTop: 6 }}
                            >
                              Inspect Run #{simulationResult.executionId} in Visual Replay Debugger
                            </Button>
                          ) : null}
                        </Space>
                      )}
                    </Card>

                    {/* Developer Code Snippets Card */}
                    <Card
                      title={
                        <Space>
                          <CodeOutlined style={{ color: "#6366f1" }} />
                          <span>Integration Code Snippets</span>
                        </Space>
                      }
                      style={{ borderRadius: 14 }}
                      extra={
                        <Radio.Group
                          size="small"
                          value={codeSnippetTab}
                          onChange={(e) => setCodeSnippetTab(e.target.value)}
                        >
                          <Radio.Button value="curl">cURL</Radio.Button>
                          <Radio.Button value="node">Node.js</Radio.Button>
                          <Radio.Button value="python">Python</Radio.Button>
                        </Radio.Group>
                      }
                    >
                      <div style={{ position: "relative" }}>
                        <pre
                          className="json-code-box"
                          style={{
                            maxHeight: 220,
                            color: "#e2e8f0",
                            paddingRight: 40,
                            fontSize: 11.5,
                          }}
                        >
                          {codeSnippetTab === "curl"
                            ? codeSnippets.curl
                            : codeSnippetTab === "node"
                            ? codeSnippets.nodeJs
                            : codeSnippets.python}
                        </pre>
                        <Button
                          size="small"
                          icon={<CopyOutlined />}
                          style={{ position: "absolute", top: 10, right: 10 }}
                          onClick={() =>
                            copy(
                              codeSnippetTab === "curl"
                                ? codeSnippets.curl
                                : codeSnippetTab === "node"
                                ? codeSnippets.nodeJs
                                : codeSnippets.python
                            )
                          }
                        />
                      </div>
                    </Card>
                  </Col>
                </Row>

                {/* Session Simulation History Table */}
                {history.length > 0 && (
                  <Card
                    title={
                      <Space>
                        <HistoryOutlined />
                        <span>Recent Simulations in this Session</span>
                      </Space>
                    }
                    style={{ borderRadius: 14, marginTop: 20 }}
                  >
                    <Table<SimulationHistoryItem>
                      size="small"
                      rowKey="id"
                      pagination={false}
                      dataSource={history}
                      columns={[
                        { title: "Time", dataIndex: "timestamp", width: 100 },
                        { title: "Workflow", dataIndex: "workflowName" },
                        {
                          title: "Mode",
                          dataIndex: "securityMode",
                          render: (m) => (
                            <Tag color={m === "valid" ? "green" : m === "invalid_signature" ? "red" : "blue"}>
                              {m}
                            </Tag>
                          ),
                        },
                        {
                          title: "Result",
                          dataIndex: "status",
                          render: (s) => (
                            <Tag color={s === "SUCCESS" ? "green" : s === "REJECTED" ? "red" : "orange"}>
                              {s}
                            </Tag>
                          ),
                        },
                        { title: "Duration", dataIndex: "durationMs", render: (ms) => `${ms}ms` },
                        {
                          title: "Run ID",
                          dataIndex: "executionId",
                          render: (id) =>
                            id ? (
                              <Button
                                type="link"
                                size="small"
                                onClick={() => navigate(`/workflows/${workflowId}/execute`)}
                              >
                                #{id}
                              </Button>
                            ) : (
                              "-"
                            ),
                        },
                      ]}
                    />
                  </Card>
                )}
              </div>
            ),
          },
          {
            key: "api-triggers",
            label: (
              <span>
                <KeyOutlined /> API Key Direct Triggers
              </span>
            ),
            children: (
              <Row gutter={[16, 16]}>
                <Col xs={24} xl={14}>
                  <Card className="ops-card console-card" title="API Trigger Builder">
                    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
                      <Typography.Text type="secondary">
                        Trigger workflows using your private API Key from backend servers or scripts.
                      </Typography.Text>
                      <div className="console-code-head">
                        <Tag color="blue">POST</Tag>
                        <Typography.Text type="secondary">{publicEndpoint}</Typography.Text>
                      </div>
                      <pre className="code-sample">
                        {`curl -X POST "${publicEndpoint}" \\\n  -H "X-API-Key: ua_live_your_key_here" \\\n  -H "Content-Type: application/json" \\\n  -d '${payloadJson.replace(/\n/g, "").replace(/\s+/g, " ")}'`}
                      </pre>
                      <Space wrap>
                        <Button
                          icon={<CopyOutlined />}
                          onClick={() =>
                            copy(
                              `curl -X POST "${publicEndpoint}" \\\n  -H "X-API-Key: ua_live_your_key_here" \\\n  -H "Content-Type: application/json" \\\n  -d '${payloadJson}'`
                            )
                          }
                        >
                          Copy cURL
                        </Button>
                        <Button
                          icon={<KeyOutlined />}
                          onClick={() => navigate(isAdmin ? ROUTES.adminApiKeys : ROUTES.credentials)}
                        >
                          Manage API Keys
                        </Button>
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
                        {
                          title: "Create company workspace",
                          description: "Each client/company gets isolated users, workflows, and keys.",
                        },
                        {
                          title: "Install workflow template",
                          description: "Use templates or build a custom DAG in the visual designer.",
                        },
                        {
                          title: "Generate API key",
                          description: "Expose secure workflow triggers using the X-API-Key header.",
                        },
                        {
                          title: "Monitor execution logs",
                          description: "Track success, failure, timing, and task-level output.",
                        },
                      ]}
                    />
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: "transformer",
            label: (
              <span>
                <ThunderboltOutlined style={{ color: "#4f46e5" }} /> Webhook Transformer & Field Mappings
              </span>
            ),
            children: (
              <Card
                className="ops-card console-card"
                title={
                  <Space>
                    <ThunderboltOutlined style={{ color: "#4f46e5" }} />
                    <span>Inbound Webhook Field Transformation & Normalization Engine</span>
                  </Space>
                }
              >
                <FieldMappingEditor
                  rules={devRules}
                  onChange={setDevRules}
                  title="Developer Sandbox Field Mappings"
                  subtitle="Configure how arbitrary incoming webhook payloads map to downstream workflow input variables"
                />
              </Card>
            ),
          },
          {
            key: "live-socket",
            label: (
              <span>
                <Badge status={connectionState === "listening" ? "processing" : "default"} /> Live Execution Stream
              </span>
            ),
            children: (
              <Card
                className="ops-card console-card"
                title="Live WebSocket Execution Log"
                extra={
                  <Space>
                    <Tag color={connectionState === "listening" && workflowId ? "green" : "default"}>
                      {connectionState === "listening" && workflowId ? "Connected" : "Select workflow"}
                    </Tag>
                    <Button size="small" onClick={() => setLiveEvents([])}>
                      Clear Stream
                    </Button>
                  </Space>
                }
              >
                {workflowId ? (
                  liveEvents.length ? (
                    <div className="live-log-list">
                      {liveEvents.map((event, index) => (
                        <div
                          className={`live-log-item status-${event.status.toLowerCase()}`}
                          key={`${event.timestamp}-${event.taskId ?? "workflow"}-${index}`}
                        >
                          <div className="live-log-meta">
                            <strong>{event.taskName ?? "Workflow"}</strong>
                            <Tag
                              color={
                                event.status === "SUCCESS"
                                  ? "green"
                                  : event.status === "FAILED"
                                  ? "red"
                                  : event.status === "RUNNING"
                                  ? "blue"
                                  : "gold"
                              }
                            >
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
                        Listening for workflow events. Fire a webhook or trigger above and live execution updates will
                        appear here.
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
            ),
          },
        ]}
      />
    </div>
  );
}
