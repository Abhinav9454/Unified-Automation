import { App, Button, Card, Form, Input, InputNumber, Select, Space, Table, Typography } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useCreateTaskMutation, useGetTasksByWorkflowQuery } from "../../services/taskService";
import { useGetWorkflowsQuery } from "../../services/workflowService";
import type { Task, TaskFormValues } from "../../types/task";
import { TASK_NODE_TYPES } from "../../utils/constants";

const configPresets: Record<string, string> = {
  HTTP: '{\n  "method": "POST",\n  "url": "https://api.your-saas.com/events",\n  "headers": {},\n  "body": {}\n}',
  WEBHOOK: '{\n  "event": "customer.created",\n  "secret": "replace-with-secret"\n}',
  CONDITION: '{\n  "if": "payload.plan == \\"pro\\"",\n  "then": "continue",\n  "else": "skip"\n}',
  DELAY: '{\n  "durationSeconds": 300,\n  "reason": "wait before follow-up"\n}',
  SCRIPT: '{\n  "runtime": "javascript",\n  "code": "return payload;"\n}',
  EMAIL: '{\n  "to": "{{customer.email}}",\n  "subject": "Welcome",\n  "template": "welcome-email"\n}',
  DATABASE: '{\n  "operation": "insert",\n  "table": "automation_events",\n  "values": {}\n}',
  TRANSFORM: '{\n  "mapping": {\n    "email": "payload.customer.email"\n  }\n}',
  APPROVAL: '{\n  "approverRole": "ROLE_ADMIN",\n  "message": "Approve this automation step"\n}',
  NOTIFICATION: '{\n  "channel": "ops",\n  "message": "Workflow event received"\n}',
};

export default function TaskList() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { data: workflows } = useGetWorkflowsQuery();
  const [workflowId, setWorkflowId] = useState<number | undefined>();
  const { data: tasks, isFetching } = useGetTasksByWorkflowQuery(workflowId!, { skip: !workflowId });
  const [createTask, { isLoading }] = useCreateTaskMutation();
  const [form] = Form.useForm<TaskFormValues>();
  const workflowOptions = useMemo(
    () => (workflows?.data ?? []).map((workflow) => ({ label: workflow.name, value: workflow.id })),
    [workflows],
  );

  useEffect(() => {
    if (!workflowId && workflowOptions.length) {
      const defaultId = workflowOptions[0].value;
      setWorkflowId(defaultId);
      form.setFieldValue("workflowId", defaultId);
    }
  }, [workflowId, workflowOptions, form]);

  if (!workflows?.data) {
    return <PageSkeleton variant="table" />;
  }

  return (
    <div>
      <Typography.Title level={2}>Task Management</Typography.Title>
      <Card style={{ marginBottom: 16 }}>
        <Form<TaskFormValues>
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            try {
              await createTask(values).unwrap();
              message.success("Task created");
            } catch {
              message.error("Task could not be created. Please check config and access.");
            }
          }}
        >
          <Form.Item name="workflowId" label="Workflow" rules={[{ required: true }]}>
            <Select options={workflowOptions} onChange={setWorkflowId} placeholder="Select workflow" />
          </Form.Item>
          {workflowId && (
            <Button style={{ marginBottom: 16 }} onClick={() => navigate(`/workflows/${workflowId}/logs`)}>
              Open Execution Logs
            </Button>
          )}
          <Form.Item name="name" label="Task Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="Type" rules={[{ required: true }]}>
            <Select
              options={TASK_NODE_TYPES.map((item) => ({ label: item.label, value: item.value }))}
              onChange={(value) => form.setFieldValue("config", configPresets[value] ?? "{}")}
            />
          </Form.Item>
          <Form.Item name="config" label="Config JSON">
            <Input.TextArea rows={4} placeholder='{"url":"https://example.com"}' />
          </Form.Item>
          <Space.Compact block>
            <Form.Item name="orderIndex" label="Order Index" style={{ width: "33%" }}>
              <InputNumber min={0} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item name="retryCount" label="Retries" style={{ width: "33%" }}>
              <InputNumber min={0} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item name="timeoutSeconds" label="Timeout" style={{ width: "34%" }}>
              <InputNumber min={1} style={{ width: "100%" }} />
            </Form.Item>
          </Space.Compact>
          <Button type="primary" htmlType="submit" loading={isLoading}>
            Add Task
          </Button>
        </Form>
      </Card>
      <Card title="Tasks">
        <Table<Task>
          loading={isFetching}
          dataSource={tasks?.data ?? []}
          rowKey="id"
          columns={[
            { title: "Name", dataIndex: "name" },
            { title: "Type", dataIndex: "type" },
            { title: "Order", dataIndex: "orderIndex" },
            { title: "Retries", dataIndex: "retryCount" },
            { title: "Timeout", dataIndex: "timeoutSeconds" },
            { title: "Actions", render: (_, record) => <Button onClick={() => navigate(`/tasks/${record.id}`)}>Details</Button> },
          ]}
        />
      </Card>
    </div>
  );
}
