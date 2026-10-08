import { CopyOutlined, KeyOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Drawer, Form, Input, Space, Table, Tag, Typography } from "antd";
import { useState } from "react";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import {
  useCreateApiKeyMutation,
  useGetApiKeysQuery,
  useRevokeApiKeyMutation,
} from "../../services/apiKeyService";
import type { ApiKey, ApiKeyCreatePayload } from "../../types/apiKey";
import { formatDateTime } from "../../utils/formatters";

export default function ApiKeyManagement() {
  const { message, modal } = App.useApp();
  const { data, isFetching } = useGetApiKeysQuery();
  const [createApiKey, { isLoading }] = useCreateApiKeyMutation();
  const [revokeApiKey] = useRevokeApiKeyMutation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [plainTextKey, setPlainTextKey] = useState<string | null>(null);
  const [form] = Form.useForm<ApiKeyCreatePayload>();

  if (isFetching && !data?.data) {
    return <PageSkeleton variant="table" />;
  }

  const submit = async (values: ApiKeyCreatePayload) => {
    const response = await createApiKey(values).unwrap();
    setPlainTextKey(response.data.plainTextKey);
    message.success("API key created. Copy it now.");
  };

  const copyKey = async (value: string) => {
    await navigator.clipboard.writeText(value);
    message.success("Copied");
  };

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>API Keys</Typography.Title>
          <Typography.Text type="secondary">
            Use API keys to trigger workflows from external apps, CRON jobs, scripts, and client systems.
          </Typography.Text>
        </div>
        <Button type="primary" icon={<KeyOutlined />} onClick={() => {
          setPlainTextKey(null);
          form.resetFields();
          setDrawerOpen(true);
        }}>
          New API Key
        </Button>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Typography.Title level={4}>External Execution Format</Typography.Title>
        <Typography.Paragraph>
          Send the key in the <Typography.Text code>X-API-Key</Typography.Text> header:
        </Typography.Paragraph>
        <pre className="code-sample">{`curl -X POST ${typeof window !== "undefined" ? window.location.origin : "https://unified-automation.onrender.com"}/api/public/workflows/{workflowId}/execute \\
  -H "X-API-Key: ua_live_your_key_here"`}</pre>
      </Card>

      <Card>
        <Table<ApiKey>
          rowKey="id"
          loading={isFetching}
          dataSource={data?.data ?? []}
          columns={[
            { title: "Name", dataIndex: "name" },
            { title: "Prefix", dataIndex: "keyPrefix", render: (value) => <Typography.Text code>{value}...</Typography.Text> },
            { title: "Status", dataIndex: "active", render: (active) => <Tag color={active ? "green" : "red"}>{active ? "ACTIVE" : "REVOKED"}</Tag> },
            { title: "Last Used", dataIndex: "lastUsedAt", render: formatDateTime },
            { title: "Expires", dataIndex: "expiresAt", render: (value) => value ? formatDateTime(value) : "Never" },
            {
              title: "Actions",
              render: (_, record) => (
                <Button
                  danger
                  disabled={!record.active}
                  onClick={() =>
                    modal.confirm({
                      title: "Revoke API key?",
                      content: "Existing integrations using this key will stop working immediately.",
                      onOk: async () => {
                        await revokeApiKey(record.id).unwrap();
                        message.success("API key revoked");
                      },
                    })
                  }
                >
                  Revoke
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Drawer title="Create API Key" open={drawerOpen} onClose={() => setDrawerOpen(false)} width={520}>
        <Form<ApiKeyCreatePayload> form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="name" label="Key Name" rules={[{ required: true }]}>
            <Input placeholder="Production integration key" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={isLoading} block>
            Generate Key
          </Button>
        </Form>

        {plainTextKey && (
          <Alert
            style={{ marginTop: 18 }}
            type="success"
            showIcon
            message="Copy this key now"
            description={
              <Space direction="vertical" style={{ width: "100%" }}>
                <Typography.Paragraph>
                  This full key is shown only once. Store it safely in your integration.
                </Typography.Paragraph>
                <Input.TextArea value={plainTextKey} rows={3} readOnly />
                <Button icon={<CopyOutlined />} onClick={() => copyKey(plainTextKey)}>
                  Copy API Key
                </Button>
              </Space>
            }
          />
        )}
      </Drawer>
    </div>
  );
}
