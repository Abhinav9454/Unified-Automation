import { ApiOutlined, CheckCircleOutlined, KeyOutlined, PlusOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { Button, Card, Col, Progress, Row, Space, Statistic, Table, Tag, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetBackendHealthQuery } from "../../services/healthService";
import { useGetReportSummaryQuery } from "../../services/reportService";
import type { ExecutionLog } from "../../types/report";
import { ROUTES } from "../../utils/constants";
import { formatDateTime, formatDuration } from "../../utils/formatters";

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, isLoading } = useGetReportSummaryQuery();
  const { data: health, isFetching: checkingHealth, refetch: refetchHealth } = useGetBackendHealthQuery();
  const summary = data?.data;
  const totalExecutions = (summary?.successExecutions ?? 0) + (summary?.failedExecutions ?? 0);
  const successRate = totalExecutions ? Math.round(((summary?.successExecutions ?? 0) / totalExecutions) * 100) : 0;
  const activeWorkflows = summary?.activeWorkflowCount ?? 0;
  const workflowCount = summary?.workflowCount ?? 0;
  const taskCount = summary?.taskCount ?? 0;
  const onboardingScore = Math.min(100, (workflowCount ? 34 : 0) + (taskCount ? 33 : 0) + (totalExecutions ? 33 : 0));
  const chartData = (summary?.recentExecutions ?? []).slice().reverse().map((item, index) => ({
    name: `Run ${index + 1}`,
    success: item.status === "SUCCESS" ? 1 : 0,
    failed: item.status === "FAILED" ? 1 : 0,
  }));

  if (isLoading) {
    return <PageSkeleton variant="dashboard" />;
  }

  return (
    <div>
      <div className="saas-hero">
        <span className="saas-kicker">Unified Automation Command Center</span>
        <Typography.Title level={1} className="saas-hero-title">
          Ship automations like a SaaS platform, not a pile of scripts.
        </Typography.Title>
        <Typography.Paragraph className="saas-hero-copy">
          Create workflow pipelines, expose secure API triggers, monitor execution health, and keep each company workspace isolated.
        </Typography.Paragraph>
        <div className="saas-hero-actions">
          <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate(ROUTES.workflowNew)}>
            Build Workflow
          </Button>
          <Button size="large" icon={<KeyOutlined />} onClick={() => navigate(ROUTES.adminApiKeys)}>
            Generate API Key
          </Button>
          <Button size="large" icon={<ApiOutlined />} onClick={() => window.open("/api/swagger-ui.html", "_blank")}>
            Open API Docs
          </Button>
        </div>
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Total Workflows" value={workflowCount} /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Active Workflows" value={activeWorkflows} /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Success Rate" value={successRate} suffix="%" /></Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="metric-card"><Statistic title="Automation Tasks" value={taskCount} /></Card>
        </Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Launch Readiness">
            <Progress type="dashboard" percent={onboardingScore} strokeColor={{ "0%": "#f59e0b", "100%": "#14b8a6" }} />
            <div style={{ marginTop: 14 }}>
              <div className="checklist-item">
                <Space><CheckCircleOutlined style={{ color: workflowCount ? "#059669" : "#94a3b8" }} /> Create a workflow</Space>
                <Tag color={workflowCount ? "green" : "default"}>{workflowCount ? "DONE" : "OPEN"}</Tag>
              </div>
              <div className="checklist-item">
                <Space><ThunderboltOutlined style={{ color: taskCount ? "#059669" : "#94a3b8" }} /> Add executable tasks</Space>
                <Tag color={taskCount ? "green" : "default"}>{taskCount ? "DONE" : "OPEN"}</Tag>
              </div>
              <div className="checklist-item">
                <Space><ApiOutlined style={{ color: totalExecutions ? "#059669" : "#94a3b8" }} /> Run first execution</Space>
                <Tag color={totalExecutions ? "green" : "default"}>{totalExecutions ? "DONE" : "OPEN"}</Tag>
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Execution Trends">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Area dataKey="success" stroke="#16a34a" fill="#bbf7d0" />
                <Area dataKey="failed" stroke="#dc2626" fill="#fecaca" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Platform Health">
            <Space direction="vertical" size="large" style={{ width: "100%" }}>
              <div className="checklist-item">
                <Space>
                  <CheckCircleOutlined style={{ color: health?.status === "UP" ? "#059669" : "#dc2626" }} />
                  Backend API
                </Space>
                <Tag color={health?.status === "UP" ? "green" : "red"}>
                  {checkingHealth ? "CHECKING" : health?.status ?? "UNKNOWN"}
                </Tag>
              </div>
              <div>
                <Typography.Text type="secondary">Tenant isolation</Typography.Text>
                <Progress percent={100} showInfo={false} strokeColor="#14b8a6" />
              </div>
              <div>
                <Typography.Text type="secondary">API trigger gateway</Typography.Text>
                <Progress percent={100} showInfo={false} strokeColor="#0f766e" />
              </div>
              <div>
                <Typography.Text type="secondary">Execution observability</Typography.Text>
                <Progress percent={totalExecutions ? 100 : 45} showInfo={false} strokeColor="#f59e0b" />
              </div>
              <Typography.Paragraph type="secondary">
                Workflows, users, API keys, reports, and settings are fetched from live backend services.
              </Typography.Paragraph>
              <Button onClick={() => refetchHealth()} loading={checkingHealth}>
                Recheck Backend
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card className="ops-card" title="Recent Execution Logs">
            <Table<ExecutionLog>
              rowKey="id"
              dataSource={summary?.recentExecutions ?? []}
              pagination={false}
              columns={[
                { title: "Workflow", dataIndex: "workflowName" },
                { title: "Task", dataIndex: "taskName", render: (value) => value ?? "Workflow" },
                {
                  title: "Status",
                  dataIndex: "status",
                  render: (status) => <Tag color={status === "SUCCESS" ? "green" : status === "FAILED" ? "red" : "blue"}>{status}</Tag>,
                },
                { title: "Started", dataIndex: "startedAt", render: formatDateTime },
                { title: "Duration", dataIndex: "executionTimeMs", render: formatDuration },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
