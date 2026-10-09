import {
  CheckCircleOutlined,
  CodeOutlined,
  DeleteOutlined,
  EyeOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Empty,
  Input,
  Modal,
  Row,
  Space,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { useState } from "react";
import { usePreviewWebhookTransformMutation } from "../../services/workflowService";
import type { FieldMappingRule } from "../../types/workflow";

const PRESET_MAPPINGS: Record<
  string,
  { label: string; sample: Record<string, unknown>; rules: FieldMappingRule[] }
> = {
  stripe: {
    label: "Stripe Payment",
    sample: {
      id: "evt_3N8x7fLkd9w0",
      event: "payment_intent.succeeded",
      customer: {
        id: "cus_93410",
        name: "Jane Smith",
        email: "jane.smith@example.com",
      },
      amount: 4900,
      currency: "usd",
    },
    rules: [
      { sourcePath: "customer.email", targetField: "customerEmail", defaultValue: "guest@example.com" },
      { sourcePath: "customer.name", targetField: "customerName", defaultValue: "Valued Customer" },
      { sourcePath: "amount", targetField: "orderTotal", defaultValue: "0" },
      { sourcePath: "currency", targetField: "currency", defaultValue: "usd" },
      { sourcePath: "id", targetField: "transactionId" },
    ],
  },
  github: {
    label: "GitHub Webhook",
    sample: {
      action: "opened",
      repository: {
        name: "automation-os",
        full_name: "acme/automation-os",
        owner: { login: "octocat" },
      },
      pull_request: {
        number: 42,
        title: "feat: HMAC Webhook Transform Gateway",
        user: { login: "dev-lead" },
      },
    },
    rules: [
      { sourcePath: "action", targetField: "eventAction" },
      { sourcePath: "repository.full_name", targetField: "repoName" },
      { sourcePath: "pull_request.title", targetField: "prTitle" },
      { sourcePath: "pull_request.user.login", targetField: "author" },
    ],
  },
  support: {
    label: "Customer Support",
    sample: {
      ticketId: "TCK-9912",
      priority: "CRITICAL",
      customer: {
        name: "Michael Scott",
        email: "m.scott@dundermifflin.com",
      },
      subject: "Paper order delivery delayed",
    },
    rules: [
      { sourcePath: "ticketId", targetField: "id" },
      { sourcePath: "priority", targetField: "severity", defaultValue: "NORMAL" },
      { sourcePath: "customer.email", targetField: "contactEmail" },
      { sourcePath: "customer.name", targetField: "contactName" },
      { sourcePath: "subject", targetField: "summary" },
    ],
  },
};

interface FieldMappingEditorProps {
  rules: FieldMappingRule[];
  onChange: (rules: FieldMappingRule[]) => void;
  title?: string;
  subtitle?: string;
}

export function FieldMappingEditor({
  rules,
  onChange,
  title = "Inbound Field Mappings",
  subtitle = "Map raw JSON webhook fields (e.g. $.customer.email) into normalized workflow variables",
}: FieldMappingEditorProps) {
  const { message } = App.useApp();
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [samplePayload, setSamplePayload] = useState<string>(
    JSON.stringify(PRESET_MAPPINGS.stripe.sample, null, 2)
  );
  const [previewResult, setPreviewResult] = useState<{
    transformed: Record<string, unknown>;
    fieldsMapped: number;
    warnings: string[];
  } | null>(null);

  const [runPreview, { isLoading: isPreviewing }] = usePreviewWebhookTransformMutation();

  const handleAddRule = () => {
    onChange([
      ...rules,
      { sourcePath: "", targetField: "", defaultValue: "" },
    ]);
  };

  const handleUpdateRule = (index: number, key: keyof FieldMappingRule, value: string) => {
    const updated = [...rules];
    updated[index] = { ...updated[index], [key]: value };
    onChange(updated);
  };

  const handleRemoveRule = (index: number) => {
    const updated = rules.filter((_, idx) => idx !== index);
    onChange(updated);
  };

  const handleApplyPreset = (presetKey: string) => {
    const preset = PRESET_MAPPINGS[presetKey];
    if (preset) {
      onChange(preset.rules);
      setSamplePayload(JSON.stringify(preset.sample, null, 2));
      message.success(`Applied "${preset.label}" mapping template!`);
    }
  };

  const handleExecutePreview = async () => {
    if (!samplePayload.trim()) {
      message.warning("Please provide a sample JSON payload to test with.");
      return;
    }
    try {
      const res = await runPreview({
        samplePayload: samplePayload.trim(),
        fieldMappings: rules.filter((r) => r.targetField.trim() !== ""),
      }).unwrap();
      if (res.data) {
        setPreviewResult(res.data);
        message.success(`Transformed ${res.data.fieldsMapped} field(s)!`);
      }
    } catch {
      message.error("Failed to generate transformation preview. Please check JSON syntax.");
    }
  };

  return (
    <div style={{ width: "100%" }}>
      <div style={{ marginBottom: 12 }}>
        <Space direction="vertical" size={2} style={{ width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography.Text strong style={{ fontSize: 13, color: "#1e293b" }}>
              {title}
            </Typography.Text>
            <Button
              type="link"
              size="small"
              icon={<ThunderboltOutlined />}
              onClick={() => {
                setPreviewModalOpen(true);
                handleExecutePreview();
              }}
              style={{ padding: 0 }}
            >
              Test & Preview
            </Button>
          </div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {subtitle}
          </Typography.Text>
        </Space>

        <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            Templates:
          </Typography.Text>
          {Object.entries(PRESET_MAPPINGS).map(([key, preset]) => (
            <Tag
              key={key}
              color="blue"
              style={{ cursor: "pointer", borderRadius: 4, fontSize: 11 }}
              onClick={() => handleApplyPreset(key)}
            >
              + {preset.label}
            </Tag>
          ))}
        </div>
      </div>

      {rules.length === 0 ? (
        <Card
          size="small"
          style={{
            background: "#f8fafc",
            borderColor: "#e2e8f0",
            textAlign: "center",
            padding: "12px 8px",
          }}
        >
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                No custom field mappings defined. Incoming payload fields will pass through as-is.
              </Typography.Text>
            }
          >
            <Button size="small" type="dashed" icon={<PlusOutlined />} onClick={handleAddRule}>
              Add First Mapping
            </Button>
          </Empty>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 100px 32px",
              gap: 8,
              padding: "0 4px",
            }}
          >
            <Typography.Text type="secondary" style={{ fontSize: 11, fontWeight: 600 }}>
              Source JSON Path
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 11, fontWeight: 600 }}>
              Target Variable
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 11, fontWeight: 600 }}>
              Default
            </Typography.Text>
            <span />
          </div>

          {rules.map((rule, idx) => (
            <div
              key={idx}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 100px 32px",
                gap: 8,
                alignItems: "center",
              }}
            >
              <Input
                size="small"
                placeholder="$.customer.email"
                value={rule.sourcePath}
                onChange={(e) => handleUpdateRule(idx, "sourcePath", e.target.value)}
                style={{
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  fontSize: 12,
                }}
              />
              <Input
                size="small"
                placeholder="toEmail"
                value={rule.targetField}
                onChange={(e) => handleUpdateRule(idx, "targetField", e.target.value)}
                style={{
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  fontSize: 12,
                }}
              />
              <Input
                size="small"
                placeholder="Optional"
                value={rule.defaultValue ?? ""}
                onChange={(e) => handleUpdateRule(idx, "defaultValue", e.target.value)}
                style={{ fontSize: 12 }}
              />
              <Tooltip title="Delete Rule">
                <Button
                  danger
                  size="small"
                  type="text"
                  icon={<DeleteOutlined />}
                  onClick={() => handleRemoveRule(idx)}
                />
              </Tooltip>
            </div>
          ))}

          <Button
            size="small"
            type="dashed"
            icon={<PlusOutlined />}
            onClick={handleAddRule}
            style={{ marginTop: 4 }}
          >
            Add Mapping Row
          </Button>
        </div>
      )}

      <Modal
        title={
          <Space>
            <ThunderboltOutlined style={{ color: "#4f46e5" }} />
            <span>Webhook Payload Transformer Sandbox</span>
          </Space>
        }
        open={previewModalOpen}
        onCancel={() => setPreviewModalOpen(false)}
        width={760}
        footer={[
          <Button key="close" onClick={() => setPreviewModalOpen(false)}>
            Close
          </Button>,
          <Button
            key="test"
            type="primary"
            icon={<PlayCircleOutlined />}
            loading={isPreviewing}
            onClick={handleExecutePreview}
          >
            Run Transformer
          </Button>,
        ]}
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <Alert
            type="info"
            showIcon
            message="Live Field Extraction Engine"
            description="Test your field mapping expressions against arbitrary incoming JSON payloads. The right panel displays the exact normalized object injected into downstream workflow nodes."
          />

          <Row gutter={16}>
            <Col span={12}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <Typography.Text strong style={{ fontSize: 12 }}>
                  Sample Inbound Webhook JSON:
                </Typography.Text>
                <Space size={4}>
                  <Tag
                    color="default"
                    style={{ cursor: "pointer", fontSize: 10 }}
                    onClick={() => setSamplePayload(JSON.stringify(PRESET_MAPPINGS.stripe.sample, null, 2))}
                  >
                    Stripe
                  </Tag>
                  <Tag
                    color="default"
                    style={{ cursor: "pointer", fontSize: 10 }}
                    onClick={() => setSamplePayload(JSON.stringify(PRESET_MAPPINGS.github.sample, null, 2))}
                  >
                    GitHub
                  </Tag>
                </Space>
              </div>
              <Input.TextArea
                rows={12}
                value={samplePayload}
                onChange={(e) => setSamplePayload(e.target.value)}
                style={{
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  fontSize: 12,
                }}
              />
            </Col>
            <Col span={12}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <Typography.Text strong style={{ fontSize: 12 }}>
                  Transformed Output Variables:
                </Typography.Text>
                {previewResult ? (
                  <Tag color="green">
                    <CheckCircleOutlined /> {previewResult.fieldsMapped} mapped
                  </Tag>
                ) : null}
              </div>
              <div
                style={{
                  height: 254,
                  overflowY: "auto",
                  padding: 12,
                  background: "#0f172a",
                  borderRadius: 6,
                  color: "#38bdf8",
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  fontSize: 12,
                }}
              >
                {previewResult ? (
                  <pre style={{ margin: 0 }}>
                    {JSON.stringify(previewResult.transformed, null, 2)}
                  </pre>
                ) : (
                  <div style={{ color: "#64748b", marginTop: 40, textAlign: "center" }}>
                    Click "Run Transformer" to execute live preview
                  </div>
                )}
              </div>
            </Col>
          </Row>

          {previewResult?.warnings && previewResult.warnings.length > 0 ? (
            <Alert
              type="warning"
              showIcon
              message="Transformation Warnings"
              description={
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {previewResult.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              }
            />
          ) : null}
        </Space>
      </Modal>
    </div>
  );
}
