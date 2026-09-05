import { App, Button, Card, Col, Form, Input, Row, Select, Switch, Typography } from "antd";
import { useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import {
  useGetAvailableTimezonesQuery,
  useGetSystemSettingsQuery,
  useTestSmtpConnectionMutation,
  useUpdateSystemSettingsMutation,
} from "../../services/settingsService";
import type { SystemSettings } from "../../types/settings";

export default function SystemSettings() {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [form] = Form.useForm<SystemSettings>();
  const { data, isFetching } = useGetSystemSettingsQuery();
  const { data: timezones, isFetching: loadingTimezones } = useGetAvailableTimezonesQuery();
  const [updateSettings, { isLoading }] = useUpdateSystemSettingsMutation();
  const [testSmtpConnection, { isLoading: testingSmtp }] = useTestSmtpConnectionMutation();

  useEffect(() => {
    if (data?.data) {
      form.setFieldsValue(data.data);
    }
  }, [data, form]);

  const submit = async (values: SystemSettings) => {
    try {
      await updateSettings(values).unwrap();
      message.success("System settings saved");
    } catch (error) {
      message.error(readErrorMessage(error, "System settings could not be saved"));
    }
  };

  const runSmtpTest = async () => {
    try {
      const values = await form.validateFields([
        "smtpHost",
        "smtpPort",
        "smtpUsername",
        "smtpPassword",
        "smtpFromEmail",
      ]);

      await testSmtpConnection({
        smtpHost: values.smtpHost,
        smtpPort: Number(values.smtpPort),
        smtpUsername: values.smtpUsername,
        smtpPassword: values.smtpPassword,
        smtpFromEmail: values.smtpFromEmail,
        recipientEmail: user?.email ?? values.smtpFromEmail,
      }).unwrap();

      message.success(`Test email sent to ${user?.email ?? values.smtpFromEmail}`);
    } catch (error) {
      message.error(readErrorMessage(error, "SMTP test failed"));
    }
  };

  return (
    <Card loading={isFetching} className="ops-card settings-shell-card">
      <Typography.Title level={2}>System Settings</Typography.Title>
      <Typography.Paragraph type="secondary">
        Configure platform defaults for scheduling, webhooks, notifications, and workflow execution behavior.
      </Typography.Paragraph>
      <Form<SystemSettings> form={form} layout="vertical" onFinish={submit}>
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={12}>
            <Card className="settings-section-card" title="Execution & Scheduling">
              <Form.Item name="schedulerTimezone" label="Scheduler Timezone" rules={[{ required: true }]}>
                <Select
                  showSearch
                  loading={loadingTimezones}
                  options={(timezones?.data ?? ["Asia/Calcutta", "UTC"]).map((timezone) => ({
                    label: timezone,
                    value: timezone,
                  }))}
                />
              </Form.Item>
              <Form.Item name="workflowSchedulerEnabled" label="Workflow Scheduler" valuePropName="checked">
                <Switch />
              </Form.Item>
              <Form.Item name="defaultExecutionTimeoutSeconds" label="Default Execution Timeout" rules={[{ required: true }]}>
                <Select
                  options={[
                    { label: "5 minutes", value: "300" },
                    { label: "15 minutes", value: "900" },
                    { label: "30 minutes", value: "1800" },
                  ]}
                />
              </Form.Item>
            </Card>
          </Col>
          <Col xs={24} xl={12}>
            <Card className="settings-section-card" title="Webhooks & Mail">
              <Form.Item name="webhookBaseUrl" label="Webhook Base URL">
                <Input placeholder="https://automation.example.com/webhooks" />
              </Form.Item>
              <Form.Item name="smtpHost" label="SMTP Host">
                <Input placeholder="smtp.example.com" />
              </Form.Item>
              <Form.Item name="smtpPort" label="SMTP Port" rules={[{ required: true, message: "SMTP port is required" }]}>
                <Select
                  options={[
                    { label: "25", value: 25 },
                    { label: "465", value: 465 },
                    { label: "587", value: 587 },
                  ]}
                />
              </Form.Item>
              <Form.Item name="smtpUsername" label="SMTP Username">
                <Input placeholder="smtp-user@example.com" />
              </Form.Item>
              <Form.Item name="smtpPassword" label="SMTP Password">
                <Input.Password placeholder="App password or SMTP password" />
              </Form.Item>
              <Form.Item
                name="smtpFromEmail"
                label="From Email"
                rules={[{ type: "email", message: "Enter a valid sender email" }]}
              >
                <Input placeholder="noreply@example.com" />
              </Form.Item>
            </Card>
          </Col>
        </Row>
        <div className="settings-action-row">
          <Button onClick={() => void runSmtpTest()} loading={testingSmtp}>
            Test SMTP Connection
          </Button>
          <Button type="primary" htmlType="submit" loading={isLoading}>Save Settings</Button>
        </div>
      </Form>
    </Card>
  );
}

function readErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = (error as { data?: { message?: string } }).data;
    if (data?.message) {
      return data.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
