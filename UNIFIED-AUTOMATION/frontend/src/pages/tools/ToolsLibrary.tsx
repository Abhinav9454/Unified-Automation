import {
  ApiOutlined,
  BranchesOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CodeOutlined,
  DatabaseOutlined,
  FileExcelOutlined,
  GithubOutlined,
  MailOutlined,
  MessageOutlined,
  PlayCircleOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  ToolOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  message,
  Modal,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from "antd";
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES, TOOL_CATALOG } from "../../utils/constants";
import {
  useCreateToolMutation,
  useGetToolCatalogQuery,
  useTestToolMutation,
} from "../../services/toolCatalogService";
import type { CustomTool, ToolTestResponse } from "../../types/tool";

const iconByType: Record<string, JSX.Element> = {
  HTTP: <ApiOutlined />,
  WEBHOOK: <ApiOutlined />,
  CONDITION: <BranchesOutlined />,
  DELAY: <ClockCircleOutlined />,
  SCRIPT: <CodeOutlined />,
  EMAIL: <MailOutlined />,
  DATABASE: <DatabaseOutlined />,
  TRANSFORM: <ToolOutlined />,
  APPROVAL: <SafetyCertificateOutlined />,
  NOTIFICATION: <MailOutlined />,
  SLACK: <MessageOutlined />,
  DISCORD: <MessageOutlined />,
  TELEGRAM: <MessageOutlined />,
  GITHUB: <GithubOutlined />,
  GOOGLE_SHEETS: <FileExcelOutlined />,
  AI_PROMPT: <RobotOutlined />,
  AI_SUMMARIZE: <RobotOutlined />,
  AI_EXTRACT: <RobotOutlined />,
};

const DEFAULT_TEST_CONFIGS: Record<string, { config: string; payload: string }> = {
  HTTP: {
    config: JSON.stringify({ url: "https://httpbin.org/get", method: "GET" }, null, 2),
    payload: JSON.stringify({ source: "sandbox-playground" }, null, 2),
  },
  AI_PROMPT: {
    config: JSON.stringify({ prompt: "Reply with a one-sentence friendly greeting for an automation engineer." }, null, 2),
    payload: JSON.stringify({ user: "Engineer" }, null, 2),
  },
  AI_SUMMARIZE: {
    config: JSON.stringify({ textToSummarize: "Unified Automation provides seamless DAG orchestration, webhook gateways, and multi-tenant enterprise workflow capabilities across modern cloud systems." }, null, 2),
    payload: "{}",
  },
  AI_EXTRACT: {
    config: JSON.stringify({ text: "Invoice #UA-9842 with total amount $1,450.00 for Acme Corp.", fields: ["invoiceId", "amount", "company"] }, null, 2),
    payload: "{}",
  },
  EMAIL: {
    config: JSON.stringify({ to: "sandbox-test@example.com", subject: "Workflow Tool Test", template: "This is a live test from Unified Automation Tool Sandbox." }, null, 2),
    payload: "{}",
  },
  CONDITION: {
    config: JSON.stringify({ path: "status", equals: "active" }, null, 2),
    payload: JSON.stringify({ status: "active", user: "dev_lead" }, null, 2),
  },
  TRANSFORM: {
    config: JSON.stringify({ template: "Order for {{input.customer}} is ready!" }, null, 2),
    payload: JSON.stringify({ customer: "Acme Corp" }, null, 2),
  },
  SLACK: {
    config: JSON.stringify({ webhookUrl: "https://hooks.slack.com/services/test/mock", channel: "#general", message: "Hello team! Test notification from Unified Automation." }, null, 2),
    payload: "{}",
  },
  DISCORD: {
    config: JSON.stringify({ webhookUrl: "https://discord.com/api/webhooks/test/mock", content: "🚀 Automated release triggered successfully." }, null, 2),
    payload: "{}",
  },
  TELEGRAM: {
    config: JSON.stringify({ chatId: "12345678", text: "Alert: Workflow threshold reached." }, null, 2),
    payload: "{}",
  },
  GITHUB: {
    config: JSON.stringify({ owner: "unified-automation", repo: "core", title: "Automated issue report" }, null, 2),
    payload: "{}",
  },
  GOOGLE_SHEETS: {
    config: JSON.stringify({ spreadsheetId: "sheet_demo_123", values: ["2026-10-09", "Sandbox Run", "Passed"] }, null, 2),
    payload: "{}",
  },
  DELAY: {
    config: JSON.stringify({ durationSeconds: 1 }, null, 2),
    payload: "{}",
  },
  SCRIPT: {
    config: JSON.stringify({ language: "javascript", script: "return { success: true, timestamp: Date.now() };" }, null, 2),
    payload: "{}",
  },
  DATABASE: {
    config: JSON.stringify({ operation: "SELECT", table: "users" }, null, 2),
    payload: "{}",
  },
  NOTIFICATION: {
    config: JSON.stringify({ channel: "email", message: "System status: Healthy" }, null, 2),
    payload: "{}",
  },
  CUSTOM_TOOL: {
    config: JSON.stringify({ mode: "sandbox", echo: true }, null, 2),
    payload: JSON.stringify({ data: "sample_input" }, null, 2),
  },
};

type ActiveTestTarget = {
  title: string;
  type: string;
  description?: string;
  defaultConfig?: string | null;
};

export default function ToolsLibrary() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const { data: customTools } = useGetToolCatalogQuery();
  const [createTool, { isLoading: isCreating }] = useCreateToolMutation();
  const [testTool, { isLoading: isTesting }] = useTestToolMutation();

  const [activePlaygroundTool, setActivePlaygroundTool] = useState<ActiveTestTarget | null>(null);
  const [testConfigText, setTestConfigText] = useState("");
  const [testPayloadText, setTestPayloadText] = useState("");
  const [testResult, setTestResult] = useState<ToolTestResponse | null>(null);

  const existingCategoryOptions = useMemo(
    () => Array.from(new Set(TOOL_CATALOG.map((group) => group.category))).map((category) => ({ label: category, value: category })),
    [],
  );

  const customGroups = useMemo(() => {
    const groups = (customTools?.data ?? []).reduce<Record<string, CustomTool[]>>((acc, tool) => {
      acc[tool.category] = [...(acc[tool.category] ?? []), tool];
      return acc;
    }, {} as Record<string, CustomTool[]>);
    return Object.entries(groups).map(([category, tools]) => ({ category, tools }));
  }, [customTools]);

  const handleCreateTool = async (values: { name: string; type: string; category: string; description?: string; defaultConfig?: string }) => {
    try {
      await createTool(values).unwrap();
      message.success("Custom SaaS tool added successfully.");
      form.resetFields();
      setIsModalOpen(false);
    } catch {
      message.error("Unable to add tool. Please check your values and try again.");
    }
  };

  const handleOpenPlayground = (tool: { title?: string; name?: string; type: string; description?: string | null; defaultConfig?: string | null }) => {
    const title = tool.title || tool.name || tool.type;
    const defaultData = DEFAULT_TEST_CONFIGS[tool.type] || {
      config: tool.defaultConfig || "{}",
      payload: "{}",
    };

    setActivePlaygroundTool({
      title,
      type: tool.type,
      description: tool.description || undefined,
      defaultConfig: tool.defaultConfig,
    });
    setTestConfigText(tool.defaultConfig || defaultData.config);
    setTestPayloadText(defaultData.payload);
    setTestResult(null);
  };

  const handleExecuteTest = async () => {
    if (!activePlaygroundTool) return;
    try {
      const response = await testTool({
        type: activePlaygroundTool.type,
        config: testConfigText,
        inputPayload: testPayloadText,
      }).unwrap();
      if (response.data) {
        setTestResult(response.data);
        if (response.data.success) {
          message.success(`${activePlaygroundTool.title} executed successfully in ${response.data.durationMs}ms`);
        } else {
          message.warning(`Execution failed: ${response.data.errorMessage}`);
        }
      }
    } catch (err: unknown) {
      const errorMsg = (err as { data?: { message?: string } })?.data?.message || "Execution test failed. Check JSON format.";
      message.error(errorMsg);
    }
  };

  const formatOutput = (raw?: string | null) => {
    if (!raw) return "No output returned.";
    try {
      const parsed = JSON.parse(raw);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return raw;
    }
  };

  return (
    <div>
      <div className="saas-hero">
        <span className="saas-kicker">Native tool library</span>
        <Typography.Title level={1} className="saas-hero-title">Build automations from product-ready blocks</Typography.Title>
        <Typography.Paragraph className="saas-hero-copy">
          These are first-party automation tools for your SaaS: triggers, logic, data shaping, communication, AI intelligence, and app integrations. Test any tool live in sandbox before putting it into workflows.
        </Typography.Paragraph>
        <div className="saas-hero-actions">
          <Button type="primary" size="large" onClick={() => navigate(ROUTES.workflowNew)}>Open Workflow Designer</Button>
          <Button size="large" onClick={() => navigate(ROUTES.templates)}>Browse Templates</Button>
          {isAdmin && (
            <Button type="default" size="large" onClick={() => setIsModalOpen(true)}>
              Add SaaS Tool
            </Button>
          )}
        </div>
      </div>

      {[...TOOL_CATALOG].map((group) => (
        <div key={group.category} style={{ marginBottom: 28 }}>
          <Typography.Title level={3}>{group.category}</Typography.Title>
          <Row gutter={[16, 16]}>
            {group.tools.map((tool) => (
              <Col xs={24} md={12} xl={8} key={tool.type}>
                <Card
                  className="template-card"
                  hoverable
                  style={{ display: "flex", flexDirection: "column", height: "100%" }}
                >
                  <div className="template-icon">{iconByType[tool.type] ?? <ToolOutlined />}</div>
                  <Space wrap style={{ marginBottom: 8 }}>
                    <Tag color="green">{tool.type}</Tag>
                    <Tag>Native</Tag>
                  </Space>
                  <Typography.Title level={4} style={{ marginBottom: 4 }}>{tool.title}</Typography.Title>
                  <Typography.Paragraph style={{ flex: 1, color: "var(--text-secondary)" }}>
                    {tool.description}
                  </Typography.Paragraph>
                  <Divider style={{ margin: "12px 0" }} />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Button
                      type="default"
                      size="small"
                      icon={<PlayCircleOutlined />}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenPlayground(tool);
                      }}
                    >
                      Test Sandbox
                    </Button>
                    <Button
                      type="link"
                      style={{ padding: 0, fontWeight: 600 }}
                      onClick={() => navigate(ROUTES.workflowNew)}
                    >
                      Use in Flow →
                    </Button>
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        </div>
      ))}

      {customGroups.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <Typography.Title level={3}>Custom SaaS Tools</Typography.Title>
          {customGroups.map((group) => (
            <div key={group.category} style={{ marginBottom: 18 }}>
              <Typography.Title level={4}>{group.category}</Typography.Title>
              <Row gutter={[16, 16]}>
                {group.tools.map((tool) => (
                  <Col xs={24} md={12} xl={8} key={tool.id}>
                    <Card
                      className="template-card"
                      hoverable
                      style={{ display: "flex", flexDirection: "column", height: "100%" }}
                    >
                      <div className="template-icon">{iconByType[tool.type] ?? <ToolOutlined />}</div>
                      <Space wrap style={{ marginBottom: 8 }}>
                        <Tag color="blue">{tool.type}</Tag>
                        <Tag>Custom</Tag>
                      </Space>
                      <Typography.Title level={4} style={{ marginBottom: 4 }}>{tool.name}</Typography.Title>
                      <Typography.Paragraph style={{ flex: 1, color: "var(--text-secondary)" }}>
                        {tool.description ?? "Custom tool definition created for your workspace."}
                      </Typography.Paragraph>
                      <Divider style={{ margin: "12px 0" }} />
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Button
                          type="default"
                          size="small"
                          icon={<PlayCircleOutlined />}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenPlayground(tool);
                          }}
                        >
                          Test Sandbox
                        </Button>
                        <Button
                          type="link"
                          style={{ padding: 0, fontWeight: 600 }}
                          onClick={() => navigate(ROUTES.workflowNew)}
                        >
                          Use in Flow →
                        </Button>
                      </div>
                    </Card>
                  </Col>
                ))}
              </Row>
            </div>
          ))}
        </div>
      )}

      {/* Interactive Tool Sandbox Playground Modal */}
      <Modal
        open={!!activePlaygroundTool}
        title={
          activePlaygroundTool && (
            <Space align="center">
              <ThunderboltOutlined style={{ color: "var(--primary-color, #1677ff)", fontSize: 18 }} />
              <span>Tool Sandbox Playground: <strong>{activePlaygroundTool.title}</strong></span>
              <Tag color="blue">{activePlaygroundTool.type}</Tag>
            </Space>
          )
        }
        width={760}
        onCancel={() => {
          setActivePlaygroundTool(null);
          setTestResult(null);
        }}
        footer={[
          <Button key="close" onClick={() => setActivePlaygroundTool(null)}>
            Close
          </Button>,
          <Button
            key="use"
            type="default"
            onClick={() => {
              setActivePlaygroundTool(null);
              navigate(ROUTES.workflowNew);
            }}
          >
            Create Workflow with Tool
          </Button>,
          <Button
            key="run"
            type="primary"
            icon={<PlayCircleOutlined />}
            loading={isTesting}
            onClick={handleExecuteTest}
          >
            Run Sandbox Execution
          </Button>,
        ]}
      >
        {activePlaygroundTool && (
          <div>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
              {activePlaygroundTool.description ?? "Execute this tool in an isolated sandbox environment. Verifies configuration formatting, parameter substitution, and external provider dispatch."}
            </Typography.Paragraph>

            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Typography.Text strong>Tool Configuration (JSON):</Typography.Text>
                <Input.TextArea
                  rows={6}
                  value={testConfigText}
                  onChange={(e) => setTestConfigText(e.target.value)}
                  style={{
                    fontFamily: "monospace",
                    fontSize: 13,
                    marginTop: 6,
                    backgroundColor: "rgba(0,0,0,0.02)",
                  }}
                  placeholder='{"url": "https://api.example.com", "method": "GET"}'
                />
              </Col>
              <Col span={24}>
                <Typography.Text strong>Simulated Input Payload (JSON):</Typography.Text>
                <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }}>
                  Simulates data from upstream trigger or previous node step (accessible via {"{{input}}"} in template strings).
                </Typography.Text>
                <Input.TextArea
                  rows={3}
                  value={testPayloadText}
                  onChange={(e) => setTestPayloadText(e.target.value)}
                  style={{
                    fontFamily: "monospace",
                    fontSize: 13,
                    marginTop: 6,
                    backgroundColor: "rgba(0,0,0,0.02)",
                  }}
                  placeholder='{"event": "user.signup", "id": 101}'
                />
              </Col>
            </Row>

            {testResult && (
              <div style={{ marginTop: 20 }}>
                <Divider style={{ margin: "16px 0" }}>Execution Result</Divider>
                <div style={{ marginBottom: 12, display: "flex", gap: 10, alignItems: "center" }}>
                  <Tag
                    color={testResult.success ? "success" : "error"}
                    icon={testResult.success ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
                    style={{ fontSize: 13, padding: "2px 8px" }}
                  >
                    {testResult.status}
                  </Tag>
                  <Tag color="default">Duration: {testResult.durationMs}ms</Tag>
                </div>

                {testResult.errorMessage && (
                  <Alert
                    type="error"
                    showIcon
                    message="Sandbox Execution Error"
                    description={testResult.errorMessage}
                    style={{ marginBottom: 12 }}
                  />
                )}

                {testResult.output && (
                  <div>
                    <Typography.Text strong>Output Data:</Typography.Text>
                    <pre
                      style={{
                        marginTop: 6,
                        padding: 12,
                        borderRadius: 6,
                        backgroundColor: "#1e1e1e",
                        color: "#a9b7c6",
                        fontSize: 12,
                        maxHeight: 240,
                        overflowY: "auto",
                      }}
                    >
                      {formatOutput(testResult.output)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create SaaS Tool Modal */}
      <Modal
        open={isModalOpen}
        title="Add SaaS Tool"
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateTool}
          initialValues={{ category: "Custom" }}
        >
          <Form.Item name="name" label="Tool name" rules={[{ required: true, message: "Enter a name for the tool" }]}> 
            <Input placeholder="e.g. Customer Notifier" />
          </Form.Item>
          <Form.Item name="type" label="Tool type" rules={[{ required: true, message: "Enter a unique tool type" }]}>
            <Input placeholder="e.g. CUSTOMER_NOTIFIER" />
          </Form.Item>
          <Form.Item name="category" label="Category" rules={[{ required: true, message: "Choose or enter a category" }]}> 
            <Select
              mode="tags"
              options={existingCategoryOptions}
              placeholder="Choose or type a category"
              tokenSeparators={[","]}
            />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Describe how this SaaS tool is used in workflows" />
          </Form.Item>
          <Form.Item name="defaultConfig" label="Default config (JSON)">
            <Input.TextArea rows={4} placeholder='e.g. {"url":"https://api.example.com","method":"POST"}' />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={isCreating}>
                Save tool
              </Button>
              <Button onClick={() => setIsModalOpen(false)}>Cancel</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
