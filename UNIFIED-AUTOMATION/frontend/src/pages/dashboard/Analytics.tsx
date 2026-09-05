import { Alert, Card, Col, Empty, Progress, Row, Statistic, Table, Tag, Typography } from "antd";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetReportSummaryQuery } from "../../services/reportService";
import type { ExecutionLog } from "../../types/report";
import { formatDateTime, formatDuration } from "../../utils/formatters";

export default function Analytics() {
  const { data, isLoading, isError } = useGetReportSummaryQuery();
  const summary = data?.data;
  const successExecutions = summary?.successExecutions ?? 0;
  const failedExecutions = summary?.failedExecutions ?? 0;
  const totalExecutions = successExecutions + failedExecutions;
  const successRate = totalExecutions ? Math.round((successExecutions / totalExecutions) * 100) : 0;
  const failureRate = totalExecutions ? 100 - successRate : 0;
  const activeWorkflows = summary?.activeWorkflowCount ?? 0;
  const workflowCount = summary?.workflowCount ?? 0;
  const activationRate = workflowCount ? Math.round((activeWorkflows / workflowCount) * 100) : 0;
  const recentExecutions = summary?.recentExecutions ?? [];
  const averageDuration = recentExecutions.length
    ? Math.round(
        recentExecutions.reduce((total, execution) => total + (execution.executionTimeMs ?? 0), 0) / recentExecutions.length,
      )
    : 0;
  const trendData = recentExecutions.slice().reverse().map((execution, index) => ({
    name: `Run ${index + 1}`,
    success: execution.status === "SUCCESS" ? 1 : 0,
    failed: execution.status === "FAILED" ? 1 : 0,
    paused: execution.status === "PAUSED" ? 1 : 0,
  }));
  const statusData = [
    { name: "Success", value: successExecutions, color: "#16a34a" },
    { name: "Failed", value: failedExecutions, color: "#dc2626" },
    { name: "Paused", value: recentExecutions.filter((execution) => execution.status === "PAUSED").length, color: "#d97706" },
    { name: "Running", value: recentExecutions.filter((execution) => execution.status === "RUNNING").length, color: "#2563eb" },
  ].filter((item) => item.value > 0);

  if (isLoading) {
    return <PageSkeleton variant="dashboard" />;
  }

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>Analytics</Typography.Title>
          <Typography.Text type="secondary">
            Execution reliability, workflow activation, and recent runtime behavior from live report data.
          </Typography.Text>
        </div>
      </div>

      {isError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          message="Analytics data could not be loaded"
          description="Check that the backend container is running and reachable from the frontend."
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Success Rate" value={successRate} suffix="%" /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Failure Rate" value={failureRate} suffix="%" /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Active Workflow Ratio" value={activationRate} suffix="%" /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Average Duration" value={averageDuration} suffix="ms" /></Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Reliability">
            <Progress
              type="dashboard"
              percent={successRate}
              strokeColor={successRate >= 90 ? "#16a34a" : successRate >= 70 ? "#d97706" : "#dc2626"}
            />
            <Typography.Paragraph type="secondary" style={{ marginTop: 16 }}>
              Based on {totalExecutions} completed workflow execution{totalExecutions === 1 ? "" : "s"}.
            </Typography.Paragraph>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Execution Status Mix">
            {statusData.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92}>
                    {statusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No executions yet" />
            )}
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Recent Run Trend">
            {trendData.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="success" stackId="status" fill="#16a34a" />
                  <Bar dataKey="failed" stackId="status" fill="#dc2626" />
                  <Bar dataKey="paused" stackId="status" fill="#d97706" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="Run a workflow to populate trends" />
            )}
          </Card>
        </Col>
      </Row>

      <Card className="ops-card" title="Execution Detail" style={{ marginTop: 16 }}>
        <Table<ExecutionLog>
          rowKey="id"
          dataSource={recentExecutions}
          pagination={{ pageSize: 8 }}
          columns={[
            { title: "Workflow", dataIndex: "workflowName" },
            { title: "Task", dataIndex: "taskName", render: (value) => value ?? "Workflow" },
            {
              title: "Status",
              dataIndex: "status",
              render: (status) => (
                <Tag color={status === "SUCCESS" ? "green" : status === "FAILED" ? "red" : status === "PAUSED" ? "gold" : "blue"}>
                  {status}
                </Tag>
              ),
            },
            { title: "Started", dataIndex: "startedAt", render: formatDateTime },
            { title: "Duration", dataIndex: "executionTimeMs", render: formatDuration },
          ]}
        />
      </Card>
    </div>
  );
}
