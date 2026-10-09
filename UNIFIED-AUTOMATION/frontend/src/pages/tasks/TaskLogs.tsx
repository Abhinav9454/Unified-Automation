import { AlertOutlined, ArrowLeftOutlined, ClearOutlined, PlayCircleOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { App, Button, Card, Col, Input, Row, Select, Space, Statistic, Table, Tag, Typography } from "antd";
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetExecutionLogsQuery } from "../../services/taskService";
import { useRetryFailedExecutionMutation } from "../../services/workflowService";
import type { ExecutionLog } from "../../types/report";
import { ROUTES } from "../../utils/constants";
import { formatDateTime, formatDuration } from "../../utils/formatters";

export default function TaskLogs() {
  const navigate = useNavigate();
  const { workflowId } = useParams();
  const { message } = App.useApp();
  const { data, isFetching, refetch } = useGetExecutionLogsQuery(Number(workflowId));
  const [retryFailedExecution, { isLoading: isRetrying }] = useRetryFailedExecutionMutation();
  const [retryingLogId, setRetryingLogId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<ExecutionLog["status"] | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const logs = data?.data ?? [];

  if (isFetching && !data?.data) {
    return <PageSkeleton variant="table" />;
  }

  const filteredLogs = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return logs.filter((log) => {
      const statusMatches = statusFilter === "ALL" || log.status === statusFilter;
      const textMatches = !normalizedQuery
        || log.workflowName.toLowerCase().includes(normalizedQuery)
        || (log.taskName ?? "Workflow").toLowerCase().includes(normalizedQuery)
        || (log.errorMessage ?? "").toLowerCase().includes(normalizedQuery);
      return statusMatches && textMatches;
    });
  }, [logs, query, statusFilter]);

  const countByStatus = (status: ExecutionLog["status"]) => logs.filter((log) => log.status === status).length;
  const statusColor = (status: ExecutionLog["status"]) => {
    if (status === "SUCCESS") return "green";
    if (status === "FAILED") return "red";
    if (status === "TIMEOUT") return "orange";
    return "blue";
  };

  return (
    <Card>
      <Space align="center" style={{ width: "100%", justifyContent: "space-between", marginBottom: 16 }}>
        <div>
          <Typography.Title level={2} style={{ marginBottom: 0 }}>Execution Logs</Typography.Title>
          <Typography.Text type="secondary">Search workflow/task activity, filter failures, and inspect payloads.</Typography.Text>
        </div>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.workflows)}>Workflows</Button>
          <Button icon={<AlertOutlined style={{ color: "#ef4444" }} />} onClick={() => navigate(ROUTES.dlq)}>Dead Letter Queue</Button>
          <Button icon={<ClearOutlined />} onClick={() => { setQuery(""); setStatusFilter("ALL"); }}>Clear</Button>
          <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>Refresh</Button>
        </Space>
      </Space>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Total" value={logs.length} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Success" value={countByStatus("SUCCESS")} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Failed" value={countByStatus("FAILED")} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Timeout" value={countByStatus("TIMEOUT")} /></Card></Col>
      </Row>

      <Space wrap style={{ width: "100%", marginBottom: 16 }}>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Search workflow, task, or error"
          style={{ width: 320 }}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Select
          value={statusFilter}
          style={{ width: 180 }}
          onChange={setStatusFilter}
          options={[
            { value: "ALL", label: "All statuses" },
            { value: "SUCCESS", label: "Success" },
            { value: "FAILED", label: "Failed" },
            { value: "RUNNING", label: "Running" },
            { value: "TIMEOUT", label: "Timeout" },
          ]}
        />
      </Space>

      <Table<ExecutionLog>
        loading={isFetching}
        rowKey="id"
        dataSource={filteredLogs}
        expandable={{
          expandedRowRender: (record) => (
            <div>
              <Typography.Text strong>Input</Typography.Text>
              <pre className="code-sample">{record.inputData || "{}"}</pre>
              <Typography.Text strong>Output</Typography.Text>
              <pre className="code-sample">{record.outputData || record.errorMessage || "{}"}</pre>
            </div>
          ),
        }}
        columns={[
          {
            title: "Status",
            dataIndex: "status",
            render: (value: ExecutionLog["status"]) => <Tag color={statusColor(value)}>{value}</Tag>,
          },
          { title: "Task", dataIndex: "taskName", render: (value) => value ?? "Workflow" },
          { title: "Started", dataIndex: "startedAt", render: formatDateTime },
          { title: "Duration", dataIndex: "executionTimeMs", render: formatDuration },
          { title: "Error", dataIndex: "errorMessage" },
          {
            title: "Actions",
            key: "actions",
            render: (_, record: ExecutionLog) => {
              if (record.status !== "FAILED") return null;
              const isCurrentRetrying = isRetrying && retryingLogId === record.id;
              return (
                <Button
                  size="small"
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  loading={isCurrentRetrying}
                  style={{ background: "#059669", borderColor: "#059669" }}
                  onClick={async () => {
                    try {
                      setRetryingLogId(record.id);
                      await retryFailedExecution({
                        id: record.workflowId,
                        executionLogId: record.id,
                      }).unwrap();
                      message.success("Workflow retry triggered from failed task!");
                      refetch();
                    } catch (e: unknown) {
                      const msg =
                        typeof e === "object" && e && "data" in e && typeof (e as { data?: { message?: string } }).data?.message === "string"
                          ? (e as { data: { message: string } }).data.message
                          : "Retry failed";
                      message.error(msg);
                    } finally {
                      setRetryingLogId(null);
                    }
                  }}
                >
                  Retry
                </Button>
              );
            },
          },
        ]}
      />
    </Card>
  );
}
