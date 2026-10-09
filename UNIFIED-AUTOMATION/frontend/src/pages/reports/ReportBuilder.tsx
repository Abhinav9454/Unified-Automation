import { AlertOutlined, DownloadOutlined, ReloadOutlined } from "@ant-design/icons";
import { App, Button, Card, Col, Progress, Row, Space, Statistic, Table, Tag, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetReportSummaryQuery } from "../../services/reportService";
import type { ExecutionLog } from "../../types/report";
import { ROUTES } from "../../utils/constants";
import { formatDateTime, formatDuration } from "../../utils/formatters";

export default function ReportBuilder() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { data, isFetching, refetch } = useGetReportSummaryQuery();
  const summary = data?.data;

  if (isFetching && !summary) {
    return <PageSkeleton variant="dashboard" />;
  }

  const total = (summary?.successExecutions ?? 0) + (summary?.failedExecutions ?? 0);
  const successRate = total ? Math.round(((summary?.successExecutions ?? 0) / total) * 100) : 0;
  const chartData = [
    { name: "Success", value: summary?.successExecutions ?? 0 },
    { name: "Failed", value: summary?.failedExecutions ?? 0 },
  ];
  const recentExecutions = summary?.recentExecutions ?? [];

  const exportRecentExecutions = () => {
    if (!recentExecutions.length) {
      message.info("No recent executions available to export");
      return;
    }

    const headers = ["Workflow", "Task", "Status", "Started", "Completed", "DurationMs", "Error"];
    const rows = recentExecutions.map((execution) => [
      execution.workflowName,
      execution.taskName ?? "Workflow",
      execution.status,
      execution.startedAt ?? "",
      execution.completedAt ?? "",
      execution.executionTimeMs ?? "",
      execution.errorMessage ?? "",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `unified-automation-executions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    message.success("Execution report exported");
  };

  const statusColor = (status: ExecutionLog["status"]) => {
    if (status === "SUCCESS") return "green";
    if (status === "FAILED") return "red";
    if (status === "TIMEOUT") return "orange";
    return "blue";
  };

  return (
    <div>
      <Space align="center" style={{ width: "100%", justifyContent: "space-between", marginBottom: 16 }}>
        <div>
          <Typography.Title level={2} style={{ marginBottom: 0 }}>Reports</Typography.Title>
          <Typography.Text type="secondary">Monitor execution quality and export recent activity for clients or audits.</Typography.Text>
        </div>
        <Space>
          <Button
            danger
            icon={<AlertOutlined />}
            onClick={() => navigate(ROUTES.dlq)}
          >
            Dead Letter Queue (DLQ)
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()} loading={isFetching}>Refresh</Button>
          <Button type="primary" icon={<DownloadOutlined />} onClick={exportRecentExecutions}>Export CSV</Button>
        </Space>
      </Space>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card><Statistic title="Success Rate" value={successRate} suffix="%" /><Progress percent={successRate} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title="Workflow Count" value={summary?.workflowCount ?? 0} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title="Task Count" value={summary?.taskCount ?? 0} /></Card>
        </Col>
      </Row>
      <Card title="Execution Breakdown" style={{ marginTop: 16 }}>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Recent Executions" style={{ marginTop: 16 }}>
        <Table<ExecutionLog>
          loading={isFetching}
          rowKey="id"
          dataSource={recentExecutions}
          columns={[
            { title: "Workflow", dataIndex: "workflowName" },
            { title: "Task", dataIndex: "taskName", render: (value) => value ?? "Workflow" },
            { title: "Status", dataIndex: "status", render: (value: ExecutionLog["status"]) => <Tag color={statusColor(value)}>{value}</Tag> },
            { title: "Started", dataIndex: "startedAt", render: formatDateTime },
            { title: "Duration", dataIndex: "executionTimeMs", render: formatDuration },
          ]}
        />
      </Card>
    </div>
  );
}
