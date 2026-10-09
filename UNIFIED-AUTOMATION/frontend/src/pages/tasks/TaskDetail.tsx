import { ArrowLeftOutlined } from "@ant-design/icons";
import { App, Button, Card, Form, Input, InputNumber, Select, Space, Typography } from "antd";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useDeleteTaskMutation, useGetTaskQuery, useUpdateTaskMutation } from "../../services/taskService";
import type { TaskFormValues } from "../../types/task";
import { TASK_NODE_TYPES } from "../../utils/constants";

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const { data, isLoading } = useGetTaskQuery(Number(id));
  const [updateTask, { isLoading: updating }] = useUpdateTaskMutation();
  const [deleteTask, { isLoading: deleting }] = useDeleteTaskMutation();
  const [form] = Form.useForm<TaskFormValues>();

  useEffect(() => {
    if (!data?.data) {
      return;
    }

    form.setFieldsValue({
      workflowId: data.data.workflowId,
      name: data.data.name,
      type: data.data.type,
      config: data.data.config ?? "{}",
      orderIndex: data.data.orderIndex ?? 0,
      retryCount: data.data.retryCount ?? 0,
      timeoutSeconds: data.data.timeoutSeconds ?? 300,
    });
  }, [data, form]);

  if (isLoading) {
    return <PageSkeleton variant="detail" />;
  }

  const task = data?.data;

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>Task Detail</Typography.Title>
          <Typography.Text type="secondary">{task?.workflowName}</Typography.Text>
        </div>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(task ? `/workflows/${task.workflowId}` : "/tasks")}>Back to Workflow</Button>
          <Button
            danger
            loading={deleting}
            onClick={() =>
              modal.confirm({
                title: "Delete task?",
                content: "This removes the task from the workflow. Existing execution logs stay available.",
                onOk: async () => {
                  if (!task) {
                    return;
                  }
                  await deleteTask(task.id).unwrap();
                  message.success("Task deleted");
                  navigate(`/workflows/${task.workflowId}`);
                },
              })
            }
          >
            Delete
          </Button>
        </Space>
      </div>
      <Card>
        <Form<TaskFormValues>
          form={form}
          layout="vertical"
          onFinish={async (values) => {
            if (!task) {
              return;
            }
            await updateTask({ id: task.id, payload: { ...values, workflowId: task.workflowId } }).unwrap();
            message.success("Task updated");
          }}
        >
          <Form.Item name="name" label="Task Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="Task Type" rules={[{ required: true }]}>
            <Select options={TASK_NODE_TYPES.map((item) => ({ label: item.label, value: item.value }))} />
          </Form.Item>
          <Form.Item name="config" label="Config JSON">
            <Input.TextArea rows={10} />
          </Form.Item>
          <Space.Compact block>
            <Form.Item name="orderIndex" label="Order Index" style={{ width: "33%" }}>
              <InputNumber min={0} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item name="retryCount" label="Retries" style={{ width: "33%" }}>
              <InputNumber min={0} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item name="timeoutSeconds" label="Timeout Seconds" style={{ width: "34%" }}>
              <InputNumber min={1} style={{ width: "100%" }} />
            </Form.Item>
          </Space.Compact>
          <Button type="primary" htmlType="submit" loading={updating}>
            Save Task
          </Button>
        </Form>
      </Card>
    </div>
  );
}
