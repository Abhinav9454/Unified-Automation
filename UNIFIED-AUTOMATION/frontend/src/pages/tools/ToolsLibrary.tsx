import { ApiOutlined, BranchesOutlined, ClockCircleOutlined, CodeOutlined, DatabaseOutlined, MailOutlined, SafetyCertificateOutlined, ToolOutlined } from "@ant-design/icons";
import { Button, Card, Col, Form, Input, message, Modal, Row, Select, Space, Tag, Typography } from "antd";
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES, TOOL_CATALOG } from "../../utils/constants";
import { useCreateToolMutation, useGetToolCatalogQuery } from "../../services/toolCatalogService";
import type { CustomTool } from "../../types/tool";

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
};

export default function ToolsLibrary() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const { data: customTools } = useGetToolCatalogQuery();
  const [createTool, { isLoading }] = useCreateToolMutation();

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
    } catch (error) {
      message.error("Unable to add tool. Please check your values and try again.");
    }
  };

  return (
    <div>
      <div className="saas-hero">
        <span className="saas-kicker">Native tool library</span>
        <Typography.Title level={1} className="saas-hero-title">Build automations from product-ready blocks</Typography.Title>
        <Typography.Paragraph className="saas-hero-copy">
          These are first-party automation tools for your own SaaS: triggers, logic, data shaping, communication, approvals, and backend actions.
        </Typography.Paragraph>
        <div className="saas-hero-actions">
          <Button type="primary" size="large" onClick={() => navigate("/workflows/new")}>Open Workflow Designer</Button>
          <Button size="large" onClick={() => navigate("/templates")}>Browse Templates</Button>
          {isAdmin && (
            <Button type="default" size="large" onClick={() => setIsModalOpen(true)}>
              Add SaaS Tool
            </Button>
          )}
        </div>
      </div>

      {[...TOOL_CATALOG].map((group) => (
        <div key={group.category} style={{ marginBottom: 22 }}>
          <Typography.Title level={3}>{group.category}</Typography.Title>
          <Row gutter={[16, 16]}>
            {group.tools.map((tool) => (
              <Col xs={24} md={12} xl={8} key={tool.type}>
                <Card
                  className="template-card"
                  hoverable
                  onClick={() => navigate(ROUTES.workflowNew)}
                  style={{ cursor: "pointer", display: "flex", flexDirection: "column" }}
                >
                  <div className="template-icon">{iconByType[tool.type] ?? <ToolOutlined />}</div>
                  <Space wrap style={{ marginBottom: 8 }}>
                    <Tag color="green">{tool.type}</Tag>
                    <Tag>Native</Tag>
                  </Space>
                  <Typography.Title level={4}>{tool.title}</Typography.Title>
                  <Typography.Paragraph style={{ flex: 1 }}>{tool.description}</Typography.Paragraph>
                  <Button type="link" style={{ padding: 0, fontWeight: 600 }}>
                    Use in Workflow →
                  </Button>
                </Card>
              </Col>
            ))}
          </Row>
        </div>
      ))}

      {customGroups.length > 0 && (
        <div style={{ marginBottom: 22 }}>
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
                      onClick={() => navigate(ROUTES.workflowNew)}
                      style={{ cursor: "pointer", display: "flex", flexDirection: "column" }}
                    >
                      <div className="template-icon">{iconByType[tool.type] ?? <ToolOutlined />}</div>
                      <Space wrap style={{ marginBottom: 8 }}>
                        <Tag color="blue">{tool.type}</Tag>
                        <Tag>Custom</Tag>
                      </Space>
                      <Typography.Title level={4}>{tool.name}</Typography.Title>
                      <Typography.Paragraph style={{ flex: 1 }}>{tool.description ?? "Custom tool definition created for your workspace."}</Typography.Paragraph>
                      <Button type="link" style={{ padding: 0, fontWeight: 600 }}>
                        Use in Workflow →
                      </Button>
                    </Card>
                  </Col>
                ))}
              </Row>
            </div>
          ))}
        </div>
      )}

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
              <Button type="primary" htmlType="submit" loading={isLoading}>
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
