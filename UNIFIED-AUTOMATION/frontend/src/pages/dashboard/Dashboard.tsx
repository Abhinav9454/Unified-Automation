import {
  ApiOutlined,
  CheckCircleOutlined,
  KeyOutlined,
  PlusOutlined,
  ProfileOutlined,
  ThunderboltOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { Button, Card, Col, Progress, Row, Space, Statistic, Table, Tag, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useAuth } from "../../hooks/useAuth";
import { useGetBackendHealthQuery } from "../../services/healthService";
import { useGetReportSummaryQuery } from "../../services/reportService";
import type { ExecutionLog } from "../../types/report";
import { ROUTES } from "../../utils/constants";
import { formatDateTime, formatDuration } from "../../utils/formatters";

export default function Dashboard() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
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
          <Button size="large" icon={<KeyOutlined />} onClick={() => navigate(isAdmin ? ROUTES.adminApiKeys : ROUTES.credentials)}>
            Generate API Key
          </Button>
          <Button size="large" icon={<ApiOutlined />} onClick={() => window.open("/api/swagger-ui.html", "_blank")}>
            Open API Docs
          </Button>
        </div>
      </div>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card" hoverable onClick={() => navigate(ROUTES.workflows)} style={{ cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Statistic title="Total Workflows" value={workflowCount} />
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(99, 102, 241, 0.12)", display: "grid", placeItems: "center" }}>
                <ProfileOutlined style={{ fontSize: 22, color: "#6366f1" }} />
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card" hoverable onClick={() => navigate(ROUTES.workflows)} style={{ cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Statistic title="Active Workflows" value={activeWorkflows} />
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(16, 185, 129, 0.12)", display: "grid", placeItems: "center" }}>
                <ThunderboltOutlined style={{ fontSize: 22, color: "#10b981" }} />
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card" hoverable onClick={() => navigate(ROUTES.analytics)} style={{ cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Statistic title="Success Rate" value={successRate} suffix="%" />
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(6, 182, 212, 0.12)", display: "grid", placeItems: "center" }}>
                <CheckCircleOutlined style={{ fontSize: 22, color: "#06b6d4" }} />
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <Card className="metric-card" hoverable onClick={() => navigate(ROUTES.tasks)} style={{ cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Statistic title="Automation Tasks" value={taskCount} />
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(139, 92, 246, 0.12)", display: "grid", placeItems: "center" }}>
                <UnorderedListOutlined style={{ fontSize: 22, color: "#8b5cf6" }} />
              </div>
            </div>
          </Card>
        </Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={8}>
          <Card className="ops-card" title="Launch Readiness">
            <Progress type="dashboard" percent={onboardingScore} strokeColor={{ "0%": "#f59e0b", "100%": "#14b8a6" }} />
            <div style={{ marginTop: 14 }}>
              <div className="checklist-item" onClick={() => navigate(ROUTES.workflowNew)} style={{ cursor: "pointer" }}>
                <Space><CheckCircleOutlined style={{ color: workflowCount ? "#059669" : "#94a3b8" }} /> Create a workflow</Space>
                <Tag color={workflowCount ? "green" : "default"}>{workflowCount ? "DONE" : "OPEN"}</Tag>
              </div>
              <div className="checklist-item" onClick={() => navigate(ROUTES.tasks)} style={{ cursor: "pointer" }}>
                <Space><ThunderboltOutlined style={{ color: taskCount ? "#059669" : "#94a3b8" }} /> Add executable tasks</Space>
                <Tag color={taskCount ? "green" : "default"}>{taskCount ? "DONE" : "OPEN"}</Tag>
              </div>
              <div className="checklist-item" onClick={() => navigate(ROUTES.workflows)} style={{ cursor: "pointer" }}>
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
                <defs>
                  <linearGradient id="dashSuccessGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="dashFailedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis allowDecimals={false} stroke="#94a3b8" />
                <Tooltip />
                <Area type="monotone" dataKey="success" stroke="#10b981" strokeWidth={2} fill="url(#dashSuccessGrad)" />
                <Area type="monotone" dataKey="failed" stroke="#ef4444" strokeWidth={2} fill="url(#dashFailedGrad)" />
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
              onRow={(record) => ({
                onClick: () => {
                  if (record.workflowId) {
                    navigate(`/workflows/${record.workflowId}/logs`);
                  }
                },
                style: { cursor: record.workflowId ? "pointer" : "default" },
              })}
              columns={[
                {
                  title: "Workflow",
                  dataIndex: "workflowName",
                  render: (name) => (
                    <span style={{ color: "#4f46e5", fontWeight: 600 }}>
                      {name || "Workflow"}
                    </span>
                  ),
                },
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
