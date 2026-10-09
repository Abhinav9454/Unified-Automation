import { ArrowLeftOutlined, CopyOutlined, DownloadOutlined, DownOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { App, Button, Card, Descriptions, Dropdown, Modal, Space, Table, Tag, Typography } from "antd";
import type { MenuProps } from "antd";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetWorkflowExecutionsQuery } from "../../services/reportService";
import { useGetTasksByWorkflowQuery } from "../../services/taskService";
import {
  useDuplicateWorkflowMutation,
  useExecuteWorkflowMutation,
  useGetWorkflowQuery,
  useUpdateWorkflowStatusMutation,
  useLazyExportWorkflowQuery,
} from "../../services/workflowService";
import type { ExecutionLog } from "../../types/report";
import type { Task } from "../../types/task";
import type { WorkflowExecutionResult, WorkflowStatus } from "../../types/workflow";
import { ROUTES } from "../../utils/constants";
import { formatDateTime, formatDuration } from "../../utils/formatters";

export default function WorkflowDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const workflowId = Number(id);
  const { message } = App.useApp();
  const { data, isLoading } = useGetWorkflowQuery(workflowId);
  const { data: tasks } = useGetTasksByWorkflowQuery(workflowId);
  const { data: history, refetch } = useGetWorkflowExecutionsQuery(workflowId);
  const [executeWorkflow, { isLoading: executing }] = useExecuteWorkflowMutation();
  const [duplicateWorkflow, { isLoading: duplicating }] = useDuplicateWorkflowMutation();
  const [updateWorkflowStatus, { isLoading: updatingStatus }] = useUpdateWorkflowStatusMutation();
  const [triggerExport, { isLoading: exporting }] = useLazyExportWorkflowQuery();
  const [modalOpen, setModalOpen] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [lastExecution, setLastExecution] = useState<WorkflowExecutionResult | null>(null);

  const exportBlueprint = async () => {
    try {
      const res = await triggerExport(workflowId).unwrap();
      const payload = res.data;
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${(workflow?.name || "workflow").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-blueprint.json`;
      link.click();
      URL.revokeObjectURL(url);
      message.success("Workflow blueprint downloaded successfully");
    } catch {
      message.error("Failed to export blueprint");
    }
  };

  if (isLoading) {
    return <PageSkeleton variant="detail" />;
  }

  const workflow = data?.data;

  const execute = async () => {
    setModalOpen(true);
    setLastExecution(null);
    setStatus("Submitting execution...");
    const timers = [
      setTimeout(() => setStatus("Polling execution history..."), 800),
      setTimeout(() => setStatus("Waiting for task sequence..."), 1500),
    ];
    try {
      const result = await executeWorkflow(workflowId).unwrap();
      timers.forEach(clearTimeout);
      await refetch();
      setLastExecution(result.data);
      setStatus(result.data.message);
      if (result.data.status === "SUCCESS") {
        message.success("Workflow executed");
      } else {
        message.error(result.data.message || "Workflow execution failed");
      }
    } catch {
      timers.forEach(clearTimeout);
      await refetch();
      setStatus("Execution failed");
      message.error("Workflow execution failed");
    }
  };

  const cloneWorkflow = async () => {
    try {
      const result = await duplicateWorkflow(workflowId).unwrap();
      message.success("Workflow duplicated as a draft");
      navigate(`/workflows/${result.data.id}/edit`);
    } catch {
      message.error("Workflow could not be duplicated");
    }
  };

  const changeStatus = async (status: WorkflowStatus) => {
    try {
      await updateWorkflowStatus({ id: workflowId, status }).unwrap();
      message.success(`Workflow moved to ${status}`);
    } catch {
      message.error("Workflow status could not be updated");
    }
  };

  const statusMenu: MenuProps["items"] = (["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"] as WorkflowStatus[]).map((status) => ({
    key: status,
    label: status,
    disabled: workflow?.status === status,
    onClick: () => changeStatus(status),
  }));

  return (
    <div>
      <div className="page-title-row">
        <Typography.Title level={2}>{workflow?.name}</Typography.Title>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.workflows)}>Workflows</Button>
          <Dropdown menu={{ items: statusMenu }} trigger={["click"]}>
            <Button loading={updatingStatus}>Change Status <DownOutlined /></Button>
          </Dropdown>
          <Button icon={<CopyOutlined />} loading={duplicating} onClick={cloneWorkflow}>Duplicate</Button>
          <Button icon={<DownloadOutlined />} loading={exporting} onClick={exportBlueprint}>Export Blueprint</Button>
          <Button icon={<ThunderboltOutlined />} onClick={() => navigate(`/developer?workflowId=${workflowId}`)}>
            Simulate Webhook
          </Button>
          <Button onClick={() => navigate(`/workflows/${workflowId}/logs`)}>View Logs</Button>
          <Button type="primary" loading={executing} onClick={execute}>Execute Workflow</Button>
        </Space>
      </div>
      <Card style={{ marginBottom: 16 }}>
        <Descriptions bordered column={1}>
          <Descriptions.Item label="Status"><Tag>{workflow?.status}</Tag></Descriptions.Item>
          <Descriptions.Item label="Description">{workflow?.description || "-"}</Descriptions.Item>
          <Descriptions.Item label="Created By">{workflow?.createdByUsername || "-"}</Descriptions.Item>
          <Descriptions.Item label="Created At">{formatDateTime(workflow?.createdAt)}</Descriptions.Item>
        </Descriptions>
      </Card>
      <Card title="Tasks" style={{ marginBottom: 16 }}>
        <Table<Task>
          rowKey="id"
          dataSource={tasks?.data ?? []}
          pagination={false}
          columns={[
            { title: "Order", dataIndex: "orderIndex" },
            { title: "Name", dataIndex: "name" },
            { title: "Type", dataIndex: "type" },
            { title: "Timeout", dataIndex: "timeoutSeconds" },
          ]}
        />
      </Card>
      <Card title="Execution History">
        <Table<ExecutionLog>
          rowKey="id"
          dataSource={history?.data ?? []}
          columns={[
            {
              title: "Status",
              dataIndex: "status",
              render: (value) => <Tag color={value === "SUCCESS" ? "green" : value === "FAILED" ? "red" : "blue"}>{value}</Tag>,
            },
            { title: "Task", dataIndex: "taskName", render: (value) => value ?? "Workflow" },
            { title: "Started", dataIndex: "startedAt", render: formatDateTime },
            { title: "Duration", dataIndex: "executionTimeMs", render: formatDuration },
          ]}
        />
      </Card>
      <Modal title="Live Execution Status" open={modalOpen} onCancel={() => setModalOpen(false)} footer={<Space><Button onClick={() => setModalOpen(false)}>Close</Button></Space>}>
        <Space direction="vertical" style={{ width: "100%" }}>
          {lastExecution && (
            <Tag color={lastExecution.status === "SUCCESS" ? "green" : "red"}>
              {lastExecution.status}
            </Tag>
          )}
          <Typography.Paragraph>{status}</Typography.Paragraph>
          {lastExecution && (
            <Button type="link" onClick={() => navigate(`/workflows/${workflowId}/logs`)}>
              Open execution logs
            </Button>
          )}
        </Space>
      </Modal>
    </div>
  );
}
