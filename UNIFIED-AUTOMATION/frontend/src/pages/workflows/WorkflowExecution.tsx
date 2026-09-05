import { CheckCircleOutlined, ClockCircleOutlined, CloseCircleOutlined, PauseCircleOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { App, Button, Card, Col, List, Row, Space, Steps, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useWorkflowExecutionSocket } from "../../hooks/useWorkflowExecutionSocket";
import { useGetWorkflowExecutionsQuery } from "../../services/reportService";
import { useGetTasksByWorkflowQuery } from "../../services/taskService";
import { useExecuteWorkflowMutation, useGetWorkflowQuery } from "../../services/workflowService";
import type { ExecutionLog } from "../../types/report";
import type { WorkflowExecutionEvent, WorkflowExecutionResult } from "../../types/workflow";
import { formatDateTime, formatDuration } from "../../utils/formatters";

type ExecutionStatus = WorkflowExecutionEvent["status"] | ExecutionLog["status"];

export default function WorkflowExecution() {
  const { id } = useParams();
  const workflowId = Number(id);
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { data: workflowData, isLoading: loadingWorkflow } = useGetWorkflowQuery(workflowId);
  const { data: tasksData, isFetching: fetchingTasks } = useGetTasksByWorkflowQuery(workflowId);
  const { data: historyData, refetch: refetchHistory, isFetching: fetchingHistory } = useGetWorkflowExecutionsQuery(workflowId);
  const [executeWorkflow, { isLoading: executing }] = useExecuteWorkflowMutation();
  const { connect, disconnect } = useWorkflowExecutionSocket();
  const [liveEvents, setLiveEvents] = useState<WorkflowExecutionEvent[]>([]);
  const [lastResult, setLastResult] = useState<WorkflowExecutionResult | null>(null);

  useEffect(() => {
    if (!workflowId) {
      return;
    }
    const dispose = connect(workflowId, (event) => {
      setLiveEvents((current) => [event, ...current].slice(0, 20));
    });
    return () => {
      dispose();
      disconnect();
    };
  }, [connect, disconnect, workflowId]);

  const workflow = workflowData?.data;
  const tasks = tasksData?.data ?? [];
  const history = historyData?.data ?? [];
  const latestWorkflowRun = history.find((execution) => !execution.taskId) ?? history[0];

  const runWorkflow = async () => {
    setLiveEvents([]);
    setLastResult(null);
    try {
      const response = await executeWorkflow(workflowId).unwrap();
      setLastResult(response.data);
      await refetchHistory();
      if (response.data.status === "SUCCESS") {
        message.success("Workflow execution completed");
      } else if (response.data.status === "PAUSED") {
        message.warning(response.data.message);
      } else {
        message.error(response.data.message || "Workflow execution failed");
      }
    } catch {
      await refetchHistory();
      message.error("Workflow execution could not be started");
    }
  };

  if (loadingWorkflow) {
    return <PageSkeleton variant="detail" />;
  }

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>Execution Monitor</Typography.Title>
          <Typography.Text type="secondary">{workflow?.name ?? `Workflow #${id}`}</Typography.Text>
        </div>
        <Space>
          <Button onClick={() => navigate(`/workflows/${workflowId}`)}>Workflow Detail</Button>
          <Button onClick={() => navigate(`/workflows/${workflowId}/logs`)}>Logs</Button>
          <Button type="primary" icon={<ThunderboltOutlined />} loading={executing} onClick={runWorkflow}>
            Run Now
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Current Run">
            <Space direction="vertical" size="middle" style={{ width: "100%" }}>
              <StatusBadge status={lastResult?.status ?? latestWorkflowRun?.status} />
              <Typography.Paragraph>
                {lastResult?.message ?? latestWorkflowRun?.errorMessage ?? latestWorkflowRun?.outputData ?? "Start a run to watch live task events here."}
              </Typography.Paragraph>
              <div className="checklist-item">
                <Typography.Text type="secondary">Started</Typography.Text>
                <Typography.Text>{formatDateTime(latestWorkflowRun?.startedAt)}</Typography.Text>
              </div>
              <div className="checklist-item">
                <Typography.Text type="secondary">Duration</Typography.Text>
                <Typography.Text>{formatDuration(lastResult?.executionTimeMs ?? latestWorkflowRun?.executionTimeMs)}</Typography.Text>
              </div>
            </Space>
          </Card>
        </Col>
        <Col xs={24} xl={16}>
          <Card className="ops-card" title="Task Sequence" loading={fetchingTasks}>
            <Steps
              direction="vertical"
              items={tasks.map((task) => {
                const matchingEvent = liveEvents.find((event) => event.taskId === task.id);
                const matchingLog = history.find((execution) => execution.taskId === task.id);
                const status = matchingEvent?.status ?? matchingLog?.status;
                return {
                  title: task.name,
                  description: `${task.type} · timeout ${task.timeoutSeconds}s`,
                  status: stepStatus(status),
                  icon: stepIcon(status),
                };
              })}
            />
            {!tasks.length && (
              <Typography.Text type="secondary">
                This workflow has no saved tasks yet. Add nodes in the designer before executing.
              </Typography.Text>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={12}>
          <Card className="ops-card" title="Live Events" extra={<Tag color="green">Listening</Tag>}>
            <List
              dataSource={liveEvents}
              locale={{ emptyText: "No live events yet. Run the workflow to stream task status." }}
              renderItem={(event) => (
                <List.Item>
                  <List.Item.Meta
                    title={<Space><StatusBadge status={event.status} /> {event.taskName ?? "Workflow"}</Space>}
                    description={`${event.message} · ${formatDateTime(event.timestamp)}`}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card className="ops-card" title="Recent History" loading={fetchingHistory}>
            <List<ExecutionLog>
              dataSource={history.slice(0, 8)}
              locale={{ emptyText: "No execution history yet" }}
              renderItem={(execution) => (
                <List.Item>
                  <List.Item.Meta
                    title={<Space><StatusBadge status={execution.status} /> {execution.taskName ?? "Workflow"}</Space>}
                    description={`${formatDateTime(execution.startedAt)} · ${formatDuration(execution.executionTimeMs)}`}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}

function StatusBadge({ status }: { status?: ExecutionStatus }) {
  if (!status) {
    return <Tag>READY</Tag>;
  }
  return (
    <Tag color={status === "SUCCESS" ? "green" : status === "FAILED" ? "red" : status === "PAUSED" ? "gold" : "blue"}>
      {status}
    </Tag>
  );
}

function stepStatus(status?: ExecutionStatus) {
  if (status === "SUCCESS") {
    return "finish" as const;
  }
  if (status === "FAILED" || status === "TIMEOUT") {
    return "error" as const;
  }
  if (status === "RUNNING" || status === "PAUSED") {
    return "process" as const;
  }
  return "wait" as const;
}

function stepIcon(status?: ExecutionStatus) {
  if (status === "SUCCESS") {
    return <CheckCircleOutlined />;
  }
  if (status === "FAILED" || status === "TIMEOUT") {
    return <CloseCircleOutlined />;
  }
  if (status === "PAUSED") {
    return <PauseCircleOutlined />;
  }
  if (status === "RUNNING") {
    return <ClockCircleOutlined />;
  }
  return undefined;
}
