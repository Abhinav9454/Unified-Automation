import {
  ApiOutlined,
  ArrowRightOutlined,
  BranchesOutlined,
  BulbFilled,
  BulbOutlined,
  CheckCircleFilled,
  CheckCircleOutlined,
  CodeOutlined,
  CopyOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  GlobalOutlined,
  KeyOutlined,
  LineChartOutlined,
  LoadingOutlined,
  PlayCircleOutlined,
  RedoOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  SyncOutlined,
  ThunderboltFilled,
  ThunderboltOutlined,
  ToolOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { Badge, Button, Col, Layout, Row, Space, Tabs, Tag, Tooltip, Typography, message } from "antd";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandLogo } from "../../components/common/BrandLogo";
import { Footer } from "../../components/common/Footer";
import { useAuth } from "../../hooks/useAuth";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { setTheme } from "../../store/slices/uiSlice";
import { ROUTES } from "../../utils/constants";

const { Title, Paragraph, Text } = Typography;

// 6 Core Pillars of Unified Automation
const coreFeatures = [
  {
    icon: <BranchesOutlined style={{ fontSize: 24, color: "#6366f1" }} />,
    title: "Visual DAG Workflow Engine",
    subtitle: "ReactFlow canvas with zero code limit",
    description:
      "Design multi-step pipelines with drag-and-drop nodes. Built-in branching, loops, sub-workflow nesting, parallel splits, and conditional logic.",
    tag: "Visual Builder",
  },
  {
    icon: <RobotOutlined style={{ fontSize: 24, color: "#8b5cf6" }} />,
    title: "Gemini-Powered AI Copilot",
    subtitle: "Prompt to production workflow in seconds",
    description:
      "Type natural language instructions to auto-generate complex workflows, repair broken JSON mapping schemas, and summarize execution anomalies.",
    tag: "AI Integrated",
  },
  {
    icon: <ApiOutlined style={{ fontSize: 24, color: "#06b6d4" }} />,
    title: "Inbound Webhook Gateway",
    subtitle: "Real-time transformation & HMAC security",
    description:
      "Instantly ingest webhooks from Stripe, GitHub, Shopify, or internal services. Transform incoming schemas on-the-fly into clean pipeline payloads.",
    tag: "Universal Triggers",
  },
  {
    icon: <RedoOutlined style={{ fontSize: 24, color: "#ec4899" }} />,
    title: "Zero-Loss DLQ & Auto-Healing",
    subtitle: "Resilient failure recovery with backoff",
    description:
      "Catch transient step failures in the Dead Letter Queue. Configurable exponential jitter retries, poison-pill quarantine, and 1-click batch replays.",
    tag: "Self-Healing",
  },
  {
    icon: <SafetyCertificateOutlined style={{ fontSize: 24, color: "#10b981" }} />,
    title: "Cryptographic Credential Vault",
    subtitle: "Bank-grade AES-256 GCM encryption",
    description:
      "Secure production API tokens, database credentials, and OAuth secrets. Scoped per organization with role-based masking and audit logging.",
    tag: "SOC2-Ready Vault",
  },
  {
    icon: <LineChartOutlined style={{ fontSize: 24, color: "#f59e0b" }} />,
    title: "End-to-End Observability",
    subtitle: "WebSocket telemetry & execution analytics",
    description:
      "Live execution log streaming, millisecond duration timings, failure heatmaps, and tamper-proof audit trails for every workflow run.",
    tag: "Live Telemetry",
  },
];

// Production Blueprint Templates
const blueprintTemplates = [
  {
    id: "stripe-fraud",
    category: "Fintech & Payments",
    title: "Stripe Order & AI Fraud Detection",
    description:
      "Captures Stripe payment webhooks, runs Gemini risk analysis on customer IP/amount, sends Slack alerts, and routes valid orders to warehouse.",
    nodes: ["Stripe Webhook", "Schema Validator", "Gemini AI Risk", "Slack Alert", "Warehouse Sync"],
    runs: "24.5k runs/mo",
    rating: "4.9/5",
  },
  {
    id: "devops-incident",
    category: "Cloud & Reliability",
    title: "DevOps Incident Remediation & Rollback",
    description:
      "Listens to Sentry & Datadog alerts, classifies error severity with AI Copilot, pages on-call via PagerDuty, and executes rollback script.",
    nodes: ["Alert Hook", "AI Error Diagnosis", "PagerDuty P1", "AWS Lambda Rollback", "Status Page Update"],
    runs: "18.2k runs/mo",
    rating: "5.0/5",
  },
  {
    id: "user-onboarding",
    category: "SaaS & Growth",
    title: "Enterprise Multi-Tenant Onboarding",
    description:
      "Triggers on user signup, provisions tenant database schemas, injects default credentials into Vault, and dispatches customized email sequences.",
    nodes: ["Auth0 Signup", "Tenant Provisioner", "Vault Credential", "Stripe Subscription", "Welcome Email"],
    runs: "42.1k runs/mo",
    rating: "4.8/5",
  },
  {
    id: "exec-report",
    category: "Business Intelligence",
    title: "Automated Executive PDF Briefing",
    description:
      "Nightly Quartz cron triggers database aggregations, generates executive AI highlights, renders branded PDF digests, and emails stakeholders.",
    nodes: ["Quartz Cron", "Mongo Aggregation", "AI Summary Generator", "PDF Builder", "Email Dispatch"],
    runs: "12.8k runs/mo",
    rating: "4.9/5",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAuth();
  const themeMode = useAppSelector((state) => state.ui.theme);
  const isDark = themeMode === "dark";

  // Simulator State
  const [simActiveTab, setSimActiveTab] = useState("dag");
  const [simRunning, setSimRunning] = useState(false);
  const [simStep, setSimStep] = useState(5); // 0 to 5 (5 = all complete)
  const [simLogs, setSimLogs] = useState<string[]>([
    "2026-10-10 14:20:01 [INBOUND] POST /api/hooks/wh_live_checkout - 200 OK (12ms)",
    "2026-10-10 14:20:01 [TRANSFORM] Inbound JSON schema validated · 14 fields mapped",
    "2026-10-10 14:20:02 [AI COPILOT] Gemini-1.5 classified intent: 'TRANSACTION_NORMAL' (confidence 0.994)",
    "2026-10-10 14:20:02 [GUARDRAIL] Policy check passed: Score > 85 (Actual: 98.2)",
    "2026-10-10 14:20:02 [DISPATCH] Synced to Database & Slack #ops · Total execution time 146ms",
  ]);

  // AI Copilot prompt sandbox state
  const [aiPrompt, setAiPrompt] = useState(
    "When a Stripe customer disputes a charge > $200, freeze subscription in billing, alert #security on Slack, and queue retry via DLQ"
  );
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedFlow, setAiGeneratedFlow] = useState({
    name: "Chargeback Defense & DLQ Quarantine Pipeline",
    nodeCount: 5,
    estimatedSpeed: "45ms",
    steps: ["Stripe Webhook (dispute.created)", "Dispute Amount Guard (> $200)", "Billing API (Freeze Subscription)", "Slack Alert (#security-ops)", "DLQ Quarantine Manager (10m retry)"],
  });

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runSimulation = () => {
    if (simRunning) return;
    setSimRunning(true);
    setSimStep(0);
    setSimLogs(["[LIVE RUN] Initializing execution pipeline DAG..."]);

    const steps = [
      { step: 1, log: "[INBOUND] Ingesting HTTP POST /api/hooks/wh_live_checkout · Payload 2.4KB" },
      { step: 2, log: "[TRANSFORM] Applying JSON blueprint mapping: 14 fields normalized to schema" },
      { step: 3, log: "[AI COPILOT] Gemini AI analyzed transaction context: 0 fraud anomaly found (94ms)" },
      { step: 4, log: "[POLICY] Automatic approval condition met: Risk Score 0.02 < 0.15 threshold" },
      { step: 5, log: "[DISPATCH] Parallel execution finished: Webhook sent, Slack notified · 142ms total" },
    ];

    let current = 0;
    const interval = setInterval(() => {
      if (current < steps.length) {
        const item = steps[current];
        setSimStep(item.step);
        setSimLogs((prev) => [...prev, `${new Date().toLocaleTimeString()} ${item.log}`]);
        current++;
      } else {
        clearInterval(interval);
        setSimRunning(false);
        message.success("Simulated workflow pipeline executed successfully in 142ms!");
      }
    }, 700);
  };

  const generateWithAi = () => {
    setAiGenerating(true);
    setTimeout(() => {
      setAiGenerating(false);
      setAiGeneratedFlow({
        name: "AI Generated: " + aiPrompt.slice(0, 42) + "...",
        nodeCount: 5,
        estimatedSpeed: "48ms",
        steps: [
          "Trigger Node (Inbound Event)",
          "Condition Guard (Filter threshold)",
          "Gemini Enrichment Node",
          "Integration Dispatcher (Slack / API)",
          "DLQ Fallback Node",
        ],
      });
      message.success("Workflow blueprint generated by Gemini AI Copilot!");
    }, 900);
  };

  return (
    <Layout className="landing-shell">
      {/* Top Navigation Bar */}
      <header className="landing-header">
        <div className="landing-header-left">
          <BrandLogo size="md" showSubtitle={true} to={ROUTES.home} />
        </div>

        <nav className="landing-nav-links">
          <a href="#features" className="landing-nav-link">Features</a>
          <a href="#simulator" className="landing-nav-link">Live Sandbox</a>
          <a href="#blueprints" className="landing-nav-link">Blueprints</a>
          <a href="#architecture" className="landing-nav-link">Architecture</a>
          <a href="#security" className="landing-nav-link">Security</a>
        </nav>

        <div className="landing-header-actions">
          <Tooltip title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
            <Button
              shape="circle"
              icon={isDark ? <BulbFilled style={{ color: "#fbbf24" }} /> : <BulbOutlined />}
              onClick={() => dispatch(setTheme(isDark ? "light" : "dark"))}
              className="landing-theme-toggle"
            />
          </Tooltip>

          {isAuthenticated ? (
            <Button
              type="primary"
              icon={<DashboardOutlined />}
              onClick={() => navigate(ROUTES.dashboard)}
              style={{
                fontWeight: 700,
                background: "linear-gradient(135deg, #6366f1, #7c3aed)",
                border: "none",
                borderRadius: 10,
                height: 40,
                padding: "0 18px",
              }}
            >
              Open Workspace ({user?.organizationName || "Platform"})
            </Button>
          ) : (
            <Space size={10}>
              <Button
                onClick={() => navigate(ROUTES.login)}
                style={{ fontWeight: 600, borderRadius: 10, height: 40 }}
              >
                Sign In
              </Button>
              <Button
                type="primary"
                onClick={() => navigate(ROUTES.register)}
                style={{
                  background: "linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)",
                  border: "none",
                  fontWeight: 700,
                  borderRadius: 10,
                  height: 40,
                  padding: "0 18px",
                  boxShadow: "0 8px 20px -3px rgba(99, 102, 241, 0.45)",
                }}
              >
                Create Account
              </Button>
            </Space>
          )}
        </div>
      </header>

      <main>
        {/* ========================================================= */}
        {/* HERO SECTION */}
        {/* ========================================================= */}
        <section className="landing-hero-section">
          <div className="landing-hero-container">
            {/* Live Status Pill */}
            <div className="landing-hero-pill-badge">
              <span className="landing-pill-pulse" />
              <span className="landing-pill-text">
                Intelligent Orchestration Engine · Enterprise v2.5 with AI Copilot
              </span>
            </div>

            {/* Main Headline */}
            <Title className="landing-hero-main-title">
              Orchestrate Workflows.
              <br />
              <span className="landing-gradient-text">Automate with AI.</span>
              <br />
              Execute at Cloud Scale.
            </Title>

            {/* Hero Subtitle */}
            <Paragraph className="landing-hero-description">
              Unified Automation is the modern control plane for visual DAG pipelines, event-driven webhooks,
              Gemini-powered task generation, and resilient failure recovery. Built from the ground up for modern
              engineering, SaaS, and platform teams.
            </Paragraph>

            {/* Primary Action Buttons */}
            <div className="landing-hero-cta-group">
              {isAuthenticated ? (
                <Button
                  type="primary"
                  size="large"
                  icon={<DashboardOutlined />}
                  onClick={() => navigate(ROUTES.dashboard)}
                  className="landing-btn-hero-primary"
                >
                  Go to Command Dashboard
                </Button>
              ) : (
                <>
                  <Button
                    type="primary"
                    size="large"
                    icon={<UserAddOutlined />}
                    onClick={() => navigate(ROUTES.register)}
                    className="landing-btn-hero-primary"
                  >
                    Get Started Free
                  </Button>
                  <Button
                    size="large"
                    onClick={() => navigate(ROUTES.login)}
                    className="landing-btn-hero-secondary"
                  >
                    Sign In
                  </Button>
                </>
              )}
              <Button
                size="large"
                icon={<PlayCircleOutlined />}
                onClick={() => {
                  const el = document.getElementById("simulator");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="landing-btn-hero-ghost"
              >
                Explore Interactive Sandbox
              </Button>
            </div>

            {/* Micro Trust Strip */}
            <div className="landing-hero-stats-strip">
              <div className="landing-stat-item">
                <span className="landing-stat-value">&lt; 45ms</span>
                <span className="landing-stat-label">P99 Webhook Latency</span>
              </div>
              <div className="landing-stat-divider" />
              <div className="landing-stat-item">
                <span className="landing-stat-value">99.99%</span>
                <span className="landing-stat-label">Execution Reliability</span>
              </div>
              <div className="landing-stat-divider" />
              <div className="landing-stat-item">
                <span className="landing-stat-value">AES-256</span>
                <span className="landing-stat-label">GCM Vault Protection</span>
              </div>
              <div className="landing-stat-divider" />
              <div className="landing-stat-item">
                <span className="landing-stat-value">Gemini AI</span>
                <span className="landing-stat-label">Integrated Copilot</span>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* INTERACTIVE LIVE WORKFLOW SIMULATOR (SHOWCASE) */}
        {/* ========================================================= */}
        <section id="simulator" className="landing-simulator-section">
          <div className="landing-simulator-wrapper">
            <div className="landing-simulator-card">
              {/* Simulator Header */}
              <div className="landing-simulator-header">
                <div className="landing-simulator-window-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                  <span className="landing-simulator-title-tag">
                    <ThunderboltFilled style={{ color: "#6366f1", marginRight: 6 }} />
                    Unified Automation · Live Interactive Control Room
                  </span>
                </div>

                <div className="landing-simulator-actions">
                  <Button
                    type="primary"
                    icon={simRunning ? <LoadingOutlined /> : <PlayCircleOutlined />}
                    onClick={runSimulation}
                    loading={simRunning}
                    style={{
                      background: "linear-gradient(135deg, #10b981, #059669)",
                      border: "none",
                      fontWeight: 700,
                      borderRadius: 8,
                    }}
                  >
                    {simRunning ? "Executing Pipeline..." : "▶ Run Live Simulation"}
                  </Button>
                </div>
              </div>

              {/* Simulator Mode Tabs */}
              <div className="landing-simulator-tab-bar">
                <button
                  className={`landing-sim-tab ${simActiveTab === "dag" ? "active" : ""}`}
                  onClick={() => setSimActiveTab("dag")}
                >
                  <BranchesOutlined /> Visual DAG Pipeline
                </button>
                <button
                  className={`landing-sim-tab ${simActiveTab === "ai" ? "active" : ""}`}
                  onClick={() => setSimActiveTab("ai")}
                >
                  <RobotOutlined /> AI Copilot Generator
                </button>
                <button
                  className={`landing-sim-tab ${simActiveTab === "webhook" ? "active" : ""}`}
                  onClick={() => setSimActiveTab("webhook")}
                >
                  <ApiOutlined /> Webhook Gateway
                </button>
                <button
                  className={`landing-sim-tab ${simActiveTab === "dlq" ? "active" : ""}`}
                  onClick={() => setSimActiveTab("dlq")}
                >
                  <RedoOutlined /> DLQ Self-Healing
                </button>
              </div>

              {/* Simulator Content Area */}
              <div className="landing-simulator-body">
                {/* TAB 1: Visual DAG Pipeline */}
                {simActiveTab === "dag" && (
                  <div className="landing-dag-interactive-canvas">
                    <div className="landing-dag-node-flow">
                      {/* Node 1: Inbound Webhook */}
                      <div className={`landing-dag-node ${simStep >= 1 ? "active" : ""} ${simStep === 1 ? "running" : ""}`}>
                        <div className="node-badge-type">TRIGGER</div>
                        <div className="node-content">
                          <ApiOutlined className="node-icon" />
                          <div className="node-details">
                            <strong>Stripe Webhook</strong>
                            <span>POST /api/hooks/charge</span>
                          </div>
                        </div>
                        <div className="node-footer">
                          <span className="status-indicator">
                            {simStep >= 1 ? <CheckCircleFilled style={{ color: "#10b981" }} /> : "IDLE"}
                          </span>
                          <span className="node-timing">12ms</span>
                        </div>
                      </div>

                      <div className={`dag-connection-line ${simStep >= 2 ? "active" : ""}`}>
                        <span className="line-dot" />
                      </div>

                      {/* Node 2: Schema Validator */}
                      <div className={`landing-dag-node ${simStep >= 2 ? "active" : ""} ${simStep === 2 ? "running" : ""}`}>
                        <div className="node-badge-type">TRANSFORM</div>
                        <div className="node-content">
                          <CodeOutlined className="node-icon" />
                          <div className="node-details">
                            <strong>JSON Transformer</strong>
                            <span>Map 14 Payload Fields</span>
                          </div>
                        </div>
                        <div className="node-footer">
                          <span className="status-indicator">
                            {simStep >= 2 ? <CheckCircleFilled style={{ color: "#10b981" }} /> : "IDLE"}
                          </span>
                          <span className="node-timing">18ms</span>
                        </div>
                      </div>

                      <div className={`dag-connection-line ${simStep >= 3 ? "active" : ""}`}>
                        <span className="line-dot" />
                      </div>

                      {/* Node 3: Gemini AI Copilot */}
                      <div className={`landing-dag-node special-ai ${simStep >= 3 ? "active" : ""} ${simStep === 3 ? "running" : ""}`}>
                        <div className="node-badge-type" style={{ background: "rgba(139, 92, 246, 0.2)", color: "#a78bfa" }}>
                          AI COPILOT
                        </div>
                        <div className="node-content">
                          <RobotOutlined className="node-icon" style={{ color: "#a78bfa" }} />
                          <div className="node-details">
                            <strong>Gemini AI Analysis</strong>
                            <span>Fraud Risk & Intent Eval</span>
                          </div>
                        </div>
                        <div className="node-footer">
                          <span className="status-indicator">
                            {simStep >= 3 ? <CheckCircleFilled style={{ color: "#10b981" }} /> : "IDLE"}
                          </span>
                          <span className="node-timing">68ms</span>
                        </div>
                      </div>

                      <div className={`dag-connection-line ${simStep >= 4 ? "active" : ""}`}>
                        <span className="line-dot" />
                      </div>

                      {/* Node 4: Policy Gate */}
                      <div className={`landing-dag-node ${simStep >= 4 ? "active" : ""} ${simStep === 4 ? "running" : ""}`}>
                        <div className="node-badge-type">GUARDRAIL</div>
                        <div className="node-content">
                          <SafetyCertificateOutlined className="node-icon" />
                          <div className="node-details">
                            <strong>Policy Guard</strong>
                            <span>Score &gt; 85 Condition</span>
                          </div>
                        </div>
                        <div className="node-footer">
                          <span className="status-indicator">
                            {simStep >= 4 ? <CheckCircleFilled style={{ color: "#10b981" }} /> : "IDLE"}
                          </span>
                          <span className="node-timing">8ms</span>
                        </div>
                      </div>

                      <div className={`dag-connection-line ${simStep >= 5 ? "active" : ""}`}>
                        <span className="line-dot" />
                      </div>

                      {/* Node 5: Enterprise Dispatch */}
                      <div className={`landing-dag-node ${simStep >= 5 ? "active" : ""} ${simStep === 5 ? "running" : ""}`}>
                        <div className="node-badge-type">DISPATCH</div>
                        <div className="node-content">
                          <DatabaseOutlined className="node-icon" />
                          <div className="node-details">
                            <strong>Cloud Sync & Slack</strong>
                            <span>MongoDB + #ops-alerts</span>
                          </div>
                        </div>
                        <div className="node-footer">
                          <span className="status-indicator">
                            {simStep >= 5 ? <CheckCircleFilled style={{ color: "#10b981" }} /> : "IDLE"}
                          </span>
                          <span className="node-timing">36ms</span>
                        </div>
                      </div>
                    </div>

                    {/* Live Streaming Terminal Logs */}
                    <div className="landing-simulator-terminal">
                      <div className="terminal-header">
                        <span className="terminal-dot" />
                        <span>LIVE EXECUTION TELEMETRY STREAM (STOMP / WEBSOCKET)</span>
                        <Tag color="cyan" style={{ marginLeft: "auto", fontSize: 11 }}>
                          LATENCY: 142ms
                        </Tag>
                      </div>
                      <div className="terminal-logs">
                        {simLogs.map((log, idx) => (
                          <div key={idx} className="terminal-log-row">
                            <span className="log-arrow">›</span> {log}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: AI Copilot Workflow Generator */}
                {simActiveTab === "ai" && (
                  <div className="landing-sim-ai-pane">
                    <div className="ai-input-bar">
                      <span className="ai-sparkle">✨</span>
                      <input
                        type="text"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="Describe what you want to automate in plain English..."
                        className="ai-prompt-field"
                      />
                      <Button
                        type="primary"
                        icon={aiGenerating ? <LoadingOutlined /> : <RobotOutlined />}
                        onClick={generateWithAi}
                        loading={aiGenerating}
                        style={{
                          background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                          border: "none",
                          fontWeight: 700,
                          borderRadius: 8,
                          height: 42,
                        }}
                      >
                        Generate Flow
                      </Button>
                    </div>

                    <div className="ai-sample-pills">
                      <span style={{ fontSize: 12, color: "var(--text-secondary, #64748b)" }}>Quick Templates:</span>
                      <button
                        className="sample-pill-btn"
                        onClick={() =>
                          setAiPrompt("When Stripe payment fails, notify Slack engineering, record in MongoDB, and retry via DLQ")
                        }
                      >
                        💳 Stripe Payment Failure Alert
                      </button>
                      <button
                        className="sample-pill-btn"
                        onClick={() =>
                          setAiPrompt("When GitHub PR merged to main, run lint tests, build Docker container, and deploy to AWS")
                        }
                      >
                        🚀 GitHub CI/CD Auto-Deploy
                      </button>
                      <button
                        className="sample-pill-btn"
                        onClick={() =>
                          setAiPrompt("On new customer signup, verify tax ID via API, provision tenant organization, and send invite")
                        }
                      >
                        👥 KYC & Organization Provisioning
                      </button>
                    </div>

                    <div className="ai-generated-card">
                      <div className="ai-gen-header">
                        <div>
                          <strong>{aiGeneratedFlow.name}</strong>
                          <span style={{ display: "block", fontSize: 12, color: "#818cf8" }}>
                            Generated in 312ms · 5 nodes · Schema compliant
                          </span>
                        </div>
                        <Tag color="purple">READY TO DEPLOY</Tag>
                      </div>
                      <div className="ai-gen-steps-grid">
                        {aiGeneratedFlow.steps.map((st, i) => (
                          <div key={i} className="ai-step-pill">
                            <span className="step-num">0{i + 1}</span>
                            <span className="step-name">{st}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: Webhook Gateway */}
                {simActiveTab === "webhook" && (
                  <div className="landing-sim-webhook-pane">
                    <Row gutter={[16, 16]}>
                      <Col xs={24} md={12}>
                        <div className="webhook-code-box">
                          <div className="webhook-box-title">
                            <span>RAW INBOUND EVENT (Stripe / GitHub / Shopify)</span>
                            <Tag color="blue">HMAC SHA-256</Tag>
                          </div>
                          <pre className="webhook-code-snippet">{`{
  "event": "customer.subscription.created",
  "data": {
    "id": "sub_1Nl38F2eZvKYlo2C",
    "customer": "cus_Ox91k2J9",
    "plan": { "amount": 9900, "currency": "usd" },
    "client_ip": "198.51.100.42",
    "metadata": { "company": "Acme SaaS" }
  }
}`}</pre>
                        </div>
                      </Col>
                      <Col xs={24} md={12}>
                        <div className="webhook-code-box">
                          <div className="webhook-box-title">
                            <span>TRANSFORMED PIPELINE BLUEPRINT SCHEMA</span>
                            <Tag color="green">MAPPED & ENRICHED</Tag>
                          </div>
                          <pre className="webhook-code-snippet">{`{
  "tenantId": "org_acme_corp",
  "eventType": "TIER_UPGRADE",
  "normalizedPayload": {
    "subscriptionId": "sub_1Nl38F2eZvKYlo2C",
    "annualValueUsd": 1188.00,
    "riskAssessment": "VERIFIED_SAFE"
  },
  "routedPipelines": ["provision_seat_limits", "slack_growth_ping"]
}`}</pre>
                        </div>
                      </Col>
                    </Row>
                  </div>
                )}

                {/* TAB 4: DLQ Self-Healing */}
                {simActiveTab === "dlq" && (
                  <div className="landing-sim-dlq-pane">
                    <div className="dlq-alert-banner">
                      <div className="dlq-badge-icon">
                        <RedoOutlined style={{ fontSize: 22, color: "#ec4899" }} />
                      </div>
                      <div className="dlq-banner-text">
                        <strong>Dead Letter Queue Intercepted Failed Task</strong>
                        <span>
                          Step: `PaymentGateway.chargeCreditCard` failed with HTTP 504 Gateway Timeout. Quarantined safely. Zero data loss.
                        </span>
                      </div>
                      <Button
                        type="primary"
                        icon={<SyncOutlined />}
                        onClick={() => message.success("Task re-queued with exponential backoff · Successfully healed in 80ms!")}
                        style={{
                          background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                          border: "none",
                          fontWeight: 700,
                          borderRadius: 8,
                          marginLeft: "auto",
                        }}
                      >
                        1-Click Auto-Retry
                      </Button>
                    </div>

                    <div className="dlq-retry-timeline">
                      <div className="timeline-node complete">
                        <span className="dot" />
                        <strong>Attempt 1 (Immediate)</strong>
                        <span>Failed · HTTP 504 Gateway Timeout</span>
                      </div>
                      <div className="timeline-node complete">
                        <span className="dot" />
                        <strong>Attempt 2 (Jitter Backoff +5s)</strong>
                        <span>Failed · Target API Rate Limit</span>
                      </div>
                      <div className="timeline-node success">
                        <span className="dot" />
                        <strong>Attempt 3 (Smart Retry +15s)</strong>
                        <span>Success · Payment Captured (HTTP 200 OK)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 6 CORE PILLARS / FEATURES */}
        {/* ========================================================= */}
        <section id="features" className="landing-features-section">
          <div className="landing-section-header">
            <Tag className="landing-section-kicker">ENGINEERING FOUNDATION</Tag>
            <Title level={2} className="landing-section-title">
              Built for production-grade reliability
            </Title>
            <Paragraph className="landing-section-subtitle">
              Every component of Unified Automation is designed for distributed fault tolerance, enterprise multi-tenancy,
              and sub-second execution speeds.
            </Paragraph>
          </div>

          <div className="landing-features-grid">
            {coreFeatures.map((feat, index) => (
              <div key={index} className="landing-feature-card">
                <div className="feature-card-header">
                  <div className="feature-icon-wrapper">{feat.icon}</div>
                  <Tag className="feature-tag">{feat.tag}</Tag>
                </div>
                <Title level={4} className="feature-title">
                  {feat.title}
                </Title>
                <Text className="feature-subtitle">{feat.subtitle}</Text>
                <Paragraph className="feature-description">{feat.description}</Paragraph>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================= */}
        {/* PRODUCTION BLUEPRINTS SHOWCASE */}
        {/* ========================================================= */}
        <section id="blueprints" className="landing-blueprints-section">
          <div className="landing-section-header">
            <Tag className="landing-section-kicker">OUT-OF-THE-BOX BLUEPRINTS</Tag>
            <Title level={2} className="landing-section-title">
              Launch pre-built enterprise workflows in 1 click
            </Title>
            <Paragraph className="landing-section-subtitle">
              Don't reinvent the wheel. Deploy verified blueprints for finance, DevOps, SaaS onboarding, and daily intelligence reporting.
            </Paragraph>
          </div>

          <div className="landing-blueprints-grid">
            {blueprintTemplates.map((bp) => (
              <div key={bp.id} className="blueprint-card">
                <div className="bp-header">
                  <Tag color="purple" style={{ margin: 0, fontWeight: 700, borderRadius: 6 }}>
                    {bp.category}
                  </Tag>
                  <span className="bp-rating">⭐ {bp.rating} ({bp.runs})</span>
                </div>

                <Title level={4} className="bp-title">
                  {bp.title}
                </Title>
                <Paragraph className="bp-desc">{bp.description}</Paragraph>

                <div className="bp-pipeline-nodes">
                  {bp.nodes.map((node, i) => (
                    <span key={i} className="bp-node-chip">
                      {node}
                    </span>
                  ))}
                </div>

                <div className="bp-footer">
                  <Button
                    type="primary"
                    icon={<PlayCircleOutlined />}
                    onClick={() => {
                      if (isAuthenticated) {
                        navigate(ROUTES.templates);
                      } else {
                        navigate(ROUTES.register);
                      }
                    }}
                    style={{
                      background: "linear-gradient(135deg, #6366f1, #7c3aed)",
                      border: "none",
                      fontWeight: 700,
                      borderRadius: 8,
                      width: "100%",
                    }}
                  >
                    Deploy Blueprint
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================= */}
        {/* ENTERPRISE ARCHITECTURE & TRUST */}
        {/* ========================================================= */}
        <section id="architecture" className="landing-architecture-section">
          <div className="landing-section-header">
            <Tag className="landing-section-kicker">SYSTEM ARCHITECTURE</Tag>
            <Title level={2} className="landing-section-title">
              Modern 4-Tier Cloud Architecture
            </Title>
            <Paragraph className="landing-section-subtitle">
              High-availability design powered by Spring Boot 3, Quartz Engine, MongoDB Atlas, and Nginx reverse proxy.
            </Paragraph>
          </div>

          <div className="landing-architecture-container">
            <Row gutter={[20, 20]}>
              <Col xs={24} md={6}>
                <div className="arch-layer-card">
                  <div className="arch-layer-number">01</div>
                  <strong className="arch-layer-title">Universal Ingestion</strong>
                  <p>Inbound Webhooks, Quartz Cron Triggers, OpenAPI REST endpoints, and manual operator executions.</p>
                  <div className="arch-tech-tags">
                    <span>Webhooks</span>
                    <span>Cron</span>
                    <span>REST</span>
                  </div>
                </div>
              </Col>
              <Col xs={24} md={6}>
                <div className="arch-layer-card">
                  <div className="arch-layer-number">02</div>
                  <strong className="arch-layer-title">Transformation & Guards</strong>
                  <p>JSON schema normalizer, JWT token validation, multi-tenant organization isolation, and approval gates.</p>
                  <div className="arch-tech-tags">
                    <span>RBAC</span>
                    <span>AES-256 Vault</span>
                    <span>Approval Gate</span>
                  </div>
                </div>
              </Col>
              <Col xs={24} md={6}>
                <div className="arch-layer-card">
                  <div className="arch-layer-number">03</div>
                  <strong className="arch-layer-title">Execution & AI Engine</strong>
                  <p>ReactFlow DAG orchestrator, Gemini 1.5 AI enrichment, in-memory queueing, and Dead Letter Queue triage.</p>
                  <div className="arch-tech-tags">
                    <span>DAG Engine</span>
                    <span>Gemini AI</span>
                    <span>Zero-Drop DLQ</span>
                  </div>
                </div>
              </Col>
              <Col xs={24} md={6}>
                <div className="arch-layer-card">
                  <div className="arch-layer-number">04</div>
                  <strong className="arch-layer-title">Data & Telemetry</strong>
                  <p>MongoDB Atlas document store, STOMP WebSockets streaming, and tamper-proof compliance audit trails.</p>
                  <div className="arch-tech-tags">
                    <span>MongoDB</span>
                    <span>WebSockets</span>
                    <span>Audit Logs</span>
                  </div>
                </div>
              </Col>
            </Row>
          </div>
        </section>

        {/* ========================================================= */}
        {/* HIGH-IMPACT FINAL CALL TO ACTION */}
        {/* ========================================================= */}
        <section className="landing-cta-banner-section">
          <div className="landing-cta-banner-card">
            <div className="landing-cta-content">
              <Tag className="landing-cta-pill">ENTERPRISE WORKSPACE</Tag>
              <Title level={2} className="landing-cta-title">
                Ready to transform internal scripts into an intelligent automation engine?
              </Title>
              <Paragraph className="landing-cta-desc">
                Deploy your first visual DAG pipeline, test AI Copilot workflow generation, and expose production webhook
                endpoints in under 60 seconds.
              </Paragraph>

              <div className="landing-cta-buttons">
                {isAuthenticated ? (
                  <Button
                    type="primary"
                    size="large"
                    icon={<DashboardOutlined />}
                    onClick={() => navigate(ROUTES.dashboard)}
                    className="landing-btn-cta-primary"
                  >
                    Open Command Dashboard
                  </Button>
                ) : (
                  <>
                    <Button
                      type="primary"
                      size="large"
                      icon={<UserAddOutlined />}
                      onClick={() => navigate(ROUTES.register)}
                      className="landing-btn-cta-primary"
                    >
                      Create Free Account
                    </Button>
                    <Button
                      size="large"
                      onClick={() => navigate(ROUTES.login)}
                      className="landing-btn-cta-secondary"
                    >
                      Sign In
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Official Enterprise Footer */}
      <Footer />
    </Layout>
  );
}
