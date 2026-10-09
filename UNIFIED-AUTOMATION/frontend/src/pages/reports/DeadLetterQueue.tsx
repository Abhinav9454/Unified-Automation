import {
  AlertOutlined,
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ClearOutlined,
  CopyOutlined,
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  SearchOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetDlqLogsQuery } from "../../services/reportService";
import { useRetryFailedExecutionMutation } from "../../services/workflowService";
import type { ExecutionLog } from "../../types/report";
import { ROUTES } from "../../utils/constants";
import { formatDateTime, formatDuration } from "../../utils/formatters";

const { Text, Title, Paragraph } = Typography;
const { TextArea } = Input;

export default function DeadLetterQueue() {
  const navigate = useNavigate();
  const { message, notification } = App.useApp();
  const { data, isFetching, refetch } = useGetDlqLogsQuery();
  const [retryFailedExecution, { isLoading: isRetrying }] = useRetryFailedExecutionMutation();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<number | "ALL">("ALL");
  const [retryingLogId, setRetryingLogId] = useState<number | null>(null);

  // Edit & Retry Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [activeLog, setActiveLog] = useState<ExecutionLog | null>(null);
  const [editedPayload, setEditedPayload] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Detail Modal State
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [detailLog, setDetailLog] = useState<ExecutionLog | null>(null);

  const logs = useMemo(() => data?.data ?? [], [data?.data]);

  const uniqueWorkflows = useMemo(() => {
    const map = new Map<number, string>();
    logs.forEach((log) => {
      map.set(log.workflowId, log.workflowName);
    });
    return Array.from(map.entries()).map(([id, name]) => ({
      value: id,
      label: name,
    }));
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      const matchWorkflow = selectedWorkflowId === "ALL" || log.workflowId === selectedWorkflowId;
      const matchQuery =
        !q ||
        log.workflowName.toLowerCase().includes(q) ||
        (log.taskName ?? "").toLowerCase().includes(q) ||
        (log.errorMessage ?? "").toLowerCase().includes(q) ||
        String(log.id).includes(q);
      return matchWorkflow && matchQuery;
    });
  }, [logs, searchQuery, selectedWorkflowId]);

  const handleQuickRetry = async (log: ExecutionLog) => {
    try {
      setRetryingLogId(log.id);
      const res = await retryFailedExecution({
        id: log.workflowId,
        executionLogId: log.id,
      }).unwrap();

      notification.success({
        message: "Execution Resumed",
        description: `Workflow '${log.workflowName}' retry initiated! Execution ID: ${res.data?.workflowExecutionLogId || "New"} - Status: ${res.data?.status || "RUNNING"}`,
      });
      refetch();
    } catch (err: unknown) {
      const errMsg =
        typeof err === "object" && err && "data" in err && typeof (err as { data?: { message?: string } }).data?.message === "string"
          ? (err as { data: { message: string } }).data.message
          : "Failed to retry execution";
      notification.error({
        message: "Retry Failed",
        description: errMsg,
      });
    } finally {
      setRetryingLogId(null);
    }
  };

  const openEditModal = (log: ExecutionLog) => {
    setActiveLog(log);
    setJsonError(null);
    let initialJson = log.inputData || "{}";
    try {
      const parsed = JSON.parse(initialJson);
      initialJson = JSON.stringify(parsed, null, 2);
    } catch {
      // Keep as-is if raw string
    }
    setEditedPayload(initialJson);
    setEditModalVisible(true);
  };

  const handleCustomRetrySubmit = async () => {
    if (!activeLog) return;

    if (editedPayload.trim()) {
      try {
        JSON.parse(editedPayload);
      } catch (e: unknown) {
        setJsonError(e instanceof Error ? e.message : "Invalid JSON syntax");
        return;
      }
    }

    try {
      setRetryingLogId(activeLog.id);
      const res = await retryFailedExecution({
        id: activeLog.workflowId,
        executionLogId: activeLog.id,
        payload: editedPayload,
      }).unwrap();

      message.success("Workflow retried with edited payload!");
      notification.success({
        message: "Execution Resumed With Payload",
        description: `Workflow '${activeLog.workflowName}' resumed. Execution Log: ${res.data?.workflowExecutionLogId || "New"}`,
      });
      setEditModalVisible(false);
      refetch();
    } catch (err: unknown) {
      const errMsg =
        typeof err === "object" && err && "data" in err && typeof (err as { data?: { message?: string } }).data?.message === "string"
          ? (err as { data: { message: string } }).data.message
          : "Retry execution failed";
      notification.error({
        message: "Retry Failed",
        description: errMsg,
      });
    } finally {
      setRetryingLogId(null);
    }
  };

  const exportDlqCsv = () => {
    if (!logs.length) {
      message.info("Dead Letter Queue is empty.");
      return;
    }

    const headers = ["DLQ_ID", "Workflow_ID", "Workflow_Name", "Failed_Task", "Started_At", "Duration_MS", "Error_Message"];
    const rows = logs.map((l) => [
      l.id,
      l.workflowId,
      l.workflowName,
      l.taskName ?? "Workflow",
      l.startedAt ?? "",
      l.executionTimeMs ?? 0,
      l.errorMessage ?? "",
    ]);
    const csvContent = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dead-letter-queue-export-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    message.success("DLQ logs exported to CSV");
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    message.success(`${label} copied to clipboard`);
  };

  if (isFetching && !data) {
    return <PageSkeleton variant="table" />;
  }

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto", paddingBottom: 40 }}>
      {/* Header */}
      <Card
        style={{
          marginBottom: 20,
          background: "linear-gradient(135deg, rgba(239, 68, 68, 0.04) 0%, rgba(99, 102, 241, 0.04) 100%)",
          border: "1px solid rgba(239, 68, 68, 0.15)",
        }}
      >
        <Row justify="space-between" align="middle" gutter={[16, 16]}>
          <Col xs={24} md={16}>
            <Space align="center" size="middle">
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: 22,
                  boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)",
                }}
              >
                <AlertOutlined />
              </div>
              <div>
                <Title level={3} style={{ margin: 0 }}>
                  Dead Letter Queue (DLQ)
                </Title>
                <Text type="secondary">
                  Centralized quarantine for failed workflow tasks. Inspect crashed payloads, rectify data issues, and 1-click re-run executions.
                </Text>
              </div>
            </Space>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: "right" }}>
            <Space wrap>
              <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.reports)}>
                Reports
              </Button>
              <Button icon={<ReloadOutlined />} onClick={() => refetch()} loading={isFetching}>
                Refresh
              </Button>
              <Button type="primary" icon={<DownloadOutlined />} onClick={exportDlqCsv} disabled={logs.length === 0}>
                Export CSV
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* KPI Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={12} sm={6}>
          <Card
            bordered
            style={{
              borderLeft: "4px solid #ef4444",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <Statistic
              title="Dead Letter Executions"
              value={logs.length}
              prefix={<WarningOutlined style={{ color: "#ef4444" }} />}
              valueStyle={{ color: logs.length > 0 ? "#ef4444" : "#10b981", fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered style={{ borderLeft: "4px solid #f59e0b", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <Statistic
              title="Workflows Affected"
              value={uniqueWorkflows.length}
              valueStyle={{ fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered style={{ borderLeft: "4px solid #6366f1", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <Statistic
              title="Avg Failure Latency"
              value={
                logs.length > 0
                  ? Math.round(logs.reduce((acc, l) => acc + (l.executionTimeMs || 0), 0) / logs.length)
                  : 0
              }
              suffix="ms"
              valueStyle={{ fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered style={{ borderLeft: "4px solid #10b981", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <Statistic
              title="Recovery Mechanism"
              value="1-Click Resume"
              valueStyle={{ color: "#10b981", fontSize: 18, fontWeight: 700 }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Filter and Search Controls */}
      <Card style={{ marginBottom: 20 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={10}>
            <Input
              allowClear
              prefix={<SearchOutlined style={{ color: "#94a3b8" }} />}
              placeholder="Filter by workflow, failed step, error message or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </Col>
          <Col xs={24} md={8}>
            <Select
              style={{ width: "100%" }}
              placeholder="All Workflows"
              value={selectedWorkflowId}
              onChange={(val) => setSelectedWorkflowId(val)}
              options={[{ value: "ALL", label: "All Affected Workflows" }, ...uniqueWorkflows]}
            />
          </Col>
          <Col xs={24} md={6} style={{ textAlign: "right" }}>
            <Button
              icon={<ClearOutlined />}
              onClick={() => {
                setSearchQuery("");
                setSelectedWorkflowId("ALL");
              }}
            >
              Reset Filters
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Main DLQ Table */}
      <Card
        title={
          <Space>
            <AlertOutlined style={{ color: "#ef4444" }} />
            <span>Dead Letter Items</span>
            <Tag color="red">{filteredLogs.length}</Tag>
          </Space>
        }
      >
        {filteredLogs.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              logs.length === 0 ? (
                <div>
                  <Typography.Text strong style={{ fontSize: 16, display: "block", color: "#10b981" }}>
                    Dead Letter Queue is Clear!
                  </Typography.Text>
                  <Typography.Text type="secondary">
                    No failed workflow executions found. All task pipelines are executing normally.
                  </Typography.Text>
                </div>
              ) : (
                "No DLQ logs match the current filters."
              )
            }
          />
        ) : (
          <Table<ExecutionLog>
            rowKey="id"
            loading={isFetching}
            dataSource={filteredLogs}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            expandable={{
              expandedRowRender: (record) => (
                <div style={{ padding: "8px 0" }}>
                  <Row gutter={[16, 16]}>
                    <Col xs={24} lg={12}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <Text strong>Task Input Payload:</Text>
                        <Button
                          size="small"
                          type="text"
                          icon={<CopyOutlined />}
                          onClick={() => copyToClipboard(record.inputData || "{}", "Input payload")}
                        >
                          Copy
                        </Button>
                      </div>
                      <pre
                        style={{
                          background: "var(--color-bg-layout, #f1f5f9)",
                          padding: 12,
                          borderRadius: 8,
                          fontSize: 12,
                          maxHeight: 180,
                          overflow: "auto",
                          margin: 0,
                          border: "1px solid rgba(0,0,0,0.06)",
                        }}
                      >
                        {record.inputData || "{}"}
                      </pre>
                    </Col>
                    <Col xs={24} lg={12}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <Text strong style={{ color: "#ef4444" }}>
                          Error Diagnostic Details:
                        </Text>
                        <Button
                          size="small"
                          type="text"
                          icon={<CopyOutlined />}
                          onClick={() => copyToClipboard(record.errorMessage || "", "Error details")}
                        >
                          Copy
                        </Button>
                      </div>
                      <pre
                        style={{
                          background: "rgba(239, 68, 68, 0.05)",
                          color: "#b91c1c",
                          padding: 12,
                          borderRadius: 8,
                          fontSize: 12,
                          maxHeight: 180,
                          overflow: "auto",
                          margin: 0,
                          border: "1px solid rgba(239, 68, 68, 0.2)",
                        }}
                      >
                        {record.errorMessage || record.outputData || "No explicit stack trace recorded"}
                      </pre>
                    </Col>
                  </Row>
                </div>
              ),
            }}
            columns={[
              {
                title: "Log ID",
                dataIndex: "id",
                width: 80,
                render: (val: number) => <Text code>#{val}</Text>,
              },
              {
                title: "Workflow",
                dataIndex: "workflowName",
                render: (val: string, record: ExecutionLog) => (
                  <Space direction="vertical" size={2}>
                    <Button
                      type="link"
                      style={{ padding: 0, fontWeight: 600, height: "auto" }}
                      onClick={() => navigate(`/workflows/${record.workflowId}`)}
                    >
                      {val}
                    </Button>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      ID: {record.workflowId}
                    </Text>
                  </Space>
                ),
              },
              {
                title: "Failed Task Step",
                dataIndex: "taskName",
                render: (val: string | null) => (
                  <Tag color="volcano" style={{ fontWeight: 500 }}>
                    {val || "Workflow Engine"}
                  </Tag>
                ),
              },
              {
                title: "Failure Reason",
                dataIndex: "errorMessage",
                render: (msg: string | null) => (
                  <Tooltip title={msg || "Execution failed"}>
                    <Text
                      ellipsis={{ tooltip: false }}
                      style={{ maxWidth: 300, display: "inline-block", color: "#dc2626" }}
                    >
                      {msg || "Task execution encountered an unhandled error"}
                    </Text>
                  </Tooltip>
                ),
              },
              {
                title: "Occurred",
                dataIndex: "startedAt",
                width: 170,
                render: formatDateTime,
              },
              {
                title: "Latency",
                dataIndex: "executionTimeMs",
                width: 90,
                render: formatDuration,
              },
              {
                title: "Recovery Actions",
                key: "actions",
                fixed: "right",
                width: 250,
                render: (_, record: ExecutionLog) => {
                  const isCurrentRetrying = isRetrying && retryingLogId === record.id;
                  return (
                    <Space size="small">
                      <Button
                        type="primary"
                        size="small"
                        icon={<PlayCircleOutlined />}
                        loading={isCurrentRetrying}
                        style={{
                          background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                          borderColor: "#059669",
                        }}
                        onClick={() => handleQuickRetry(record)}
                      >
                        1-Click Re-run
                      </Button>
                      <Button
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => openEditModal(record)}
                      >
                        Edit & Retry
                      </Button>
                      <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => {
                          setDetailLog(record);
                          setDetailModalVisible(true);
                        }}
                      />
                    </Space>
                  );
                },
              },
            ]}
          />
        )}
      </Card>

      {/* Edit Payload & Retry Modal */}
      <Modal
        title={
          <Space>
            <EditOutlined style={{ color: "#6366f1" }} />
            <span>Edit Payload & Retry Workflow Execution</span>
          </Space>
        }
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        width={700}
        footer={[
          <Button key="cancel" onClick={() => setEditModalVisible(false)}>
            Cancel
          </Button>,
          <Button
            key="retry"
            type="primary"
            icon={<PlayCircleOutlined />}
            loading={isRetrying}
            onClick={handleCustomRetrySubmit}
          >
            Submit & Resume Execution
          </Button>,
        ]}
      >
        {activeLog && (
          <div>
            <Alert
              type="info"
              showIcon
              message={`Resuming from failed node: ${activeLog.taskName || "Workflow"} (ID: #${activeLog.id})`}
              description="You can modify input payload parameters below before re-triggering. The execution engine will preserve completed upstream task data and resume execution starting from this step."
              style={{ marginBottom: 16 }}
            />

            {jsonError && (
              <Alert
                type="error"
                showIcon
                message="JSON Syntax Error"
                description={jsonError}
                style={{ marginBottom: 16 }}
              />
            )}

            <div style={{ marginBottom: 8, display: "flex", justifyContent: "space-between" }}>
              <Text strong>Execution Payload (JSON):</Text>
              <Button
                size="small"
                type="link"
                onClick={() => {
                  try {
                    const parsed = JSON.parse(editedPayload);
                    setEditedPayload(JSON.stringify(parsed, null, 2));
                    setJsonError(null);
                  } catch (e: unknown) {
                    setJsonError(e instanceof Error ? e.message : "Invalid JSON format");
                  }
                }}
              >
                Format / Prettify JSON
              </Button>
            </div>

            <TextArea
              rows={12}
              style={{
                fontFamily: "monospace",
                fontSize: 13,
                backgroundColor: "var(--color-bg-layout, #0f172a)",
                color: "#f8fafc",
              }}
              value={editedPayload}
              onChange={(e) => {
                setEditedPayload(e.target.value);
                if (jsonError) setJsonError(null);
              }}
            />
          </div>
        )}
      </Modal>

      {/* Detail Inspection Modal */}
      <Modal
        title={
          <Space>
            <EyeOutlined />
            <span>Execution Diagnostic Inspection</span>
          </Space>
        }
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        width={800}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            Close
          </Button>,
          <Button
            key="retry"
            type="primary"
            icon={<PlayCircleOutlined />}
            onClick={() => {
              if (detailLog) {
                setDetailModalVisible(false);
                handleQuickRetry(detailLog);
              }
            }}
          >
            1-Click Re-run
          </Button>,
        ]}
      >
        {detailLog && (
          <div>
            <Descriptions bordered column={2} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Execution Log ID">#{detailLog.id}</Descriptions.Item>
              <Descriptions.Item label="Workflow">
                {detailLog.workflowName} (ID: {detailLog.workflowId})
              </Descriptions.Item>
              <Descriptions.Item label="Failed Task">
                {detailLog.taskName || "Workflow Engine"}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color="red">{detailLog.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Occurred At">
                {formatDateTime(detailLog.startedAt)}
              </Descriptions.Item>
              <Descriptions.Item label="Duration">
                {formatDuration(detailLog.executionTimeMs)}
              </Descriptions.Item>
            </Descriptions>

            <Divider style={{ margin: "12px 0" }} />

            <div style={{ marginBottom: 12 }}>
              <Text strong style={{ color: "#ef4444", display: "block", marginBottom: 6 }}>
                Full Failure Stack Trace / Error Message:
              </Text>
              <Paragraph
                copyable
                style={{
                  background: "rgba(239, 68, 68, 0.08)",
                  padding: 12,
                  borderRadius: 6,
                  color: "#b91c1c",
                  fontFamily: "monospace",
                  fontSize: 12,
                  whiteSpace: "pre-wrap",
                }}
              >
                {detailLog.errorMessage || "No explicit stack trace recorded."}
              </Paragraph>
            </div>

            <div>
              <Text strong style={{ display: "block", marginBottom: 6 }}>
                Input Payload Snapshot:
              </Text>
              <Paragraph
                copyable
                style={{
                  background: "var(--color-bg-layout, #f1f5f9)",
                  padding: 12,
                  borderRadius: 6,
                  fontFamily: "monospace",
                  fontSize: 12,
                  maxHeight: 250,
                  overflow: "auto",
                  whiteSpace: "pre-wrap",
                }}
              >
                {detailLog.inputData || "{}"}
              </Paragraph>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
