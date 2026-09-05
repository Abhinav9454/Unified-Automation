import { App, Button, Card, Col, Form, Input, Row, Select, Space, Table, Tag, Typography } from "antd";
import { LockOutlined, PlusOutlined } from "@ant-design/icons";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useCreateCredentialMutation, useGetCredentialsQuery, useRevokeCredentialMutation } from "../../services/securityService";
import type { CredentialCreateRequest } from "../../types/security";

export default function Credentials() {
  const [form] = Form.useForm<CredentialCreateRequest>();
  const { message } = App.useApp();
  const { data, isLoading } = useGetCredentialsQuery();
  const [createCredential, { isLoading: creating }] = useCreateCredentialMutation();
  const [revokeCredential] = useRevokeCredentialMutation();

  if (isLoading && !data) {
    return <PageSkeleton variant="split" />;
  }

  const saveCredential = async (values: CredentialCreateRequest) => {
    try {
      await createCredential(values).unwrap();
      form.resetFields();
      message.success("Credential saved encrypted");
    } catch {
      message.error("Credential could not be saved");
    }
  };

  return (
    <div>
      <div className="page-title-row">
        <Typography.Title level={2}>Credentials Vault</Typography.Title>
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card className="ops-card" title="New Connection">
            <Form form={form} layout="vertical" onFinish={saveCredential}>
              <Form.Item name="name" label="Name" rules={[{ required: true }]}>
                <Input placeholder="Production Slack" />
              </Form.Item>
              <Form.Item name="provider" label="Provider" rules={[{ required: true }]}>
                <Select
                  options={["Slack", "OpenAI", "Database", "Custom API"].map((value) => ({ label: value, value }))}
                />
              </Form.Item>
              <Form.Item name="secret" label="Secret" rules={[{ required: true }]}>
                <Input.Password placeholder="API key or connection string" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={creating} icon={<PlusOutlined />}>Save Encrypted</Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card className="ops-card" title="Saved Connections">
            <Table
              rowKey="id"
              loading={isLoading}
              dataSource={data?.data ?? []}
              columns={[
                { title: "Name", dataIndex: "name" },
                { title: "Provider", dataIndex: "provider" },
                { title: "Secret", dataIndex: "secretMask", render: (value) => <Space><LockOutlined />{value}</Space> },
                { title: "Status", dataIndex: "active", render: (value) => <Tag color={value ? "green" : "red"}>{value ? "Active" : "Revoked"}</Tag> },
                {
                  title: "Action",
                  render: (_, record) => <Button danger disabled={!record.active} onClick={() => revokeCredential(record.id)}>Revoke</Button>,
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
