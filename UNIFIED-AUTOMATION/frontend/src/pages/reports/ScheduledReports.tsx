import { ArrowLeftOutlined, CalendarOutlined, ClockCircleOutlined, FileTextOutlined } from "@ant-design/icons";
import { Button, Card, Col, List, Row, Space, Statistic, Tag, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetReportSummaryQuery } from "../../services/reportService";
import { ROUTES } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatters";

export default function ScheduledReports() {
  const navigate = useNavigate();
  const { data, isFetching, refetch } = useGetReportSummaryQuery();
  const summary = data?.data;

  if (isFetching && !summary) {
    return <PageSkeleton variant="dashboard" />;
  }

  const schedules = [
    {
      name: "Daily execution summary",
      cadence: "Every day at 09:00",
      audience: "Workspace admins",
      status: "READY",
      icon: <ClockCircleOutlined />,
    },
    {
      name: "Weekly automation health report",
      cadence: "Monday at 10:00",
      audience: "Operations team",
      status: "READY",
      icon: <CalendarOutlined />,
    },
    {
      name: "Monthly audit export",
      cadence: "1st day of each month",
      audience: "Security and compliance",
      status: "READY",
      icon: <FileTextOutlined />,
    },
  ];

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>Scheduled Reports</Typography.Title>
          <Typography.Text type="secondary">
            Prebuilt SaaS reports for admins, operations, and compliance. Delivery becomes active when SMTP is configured in Settings.
          </Typography.Text>
        </div>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.reports)}>Report Builder</Button>
          <Button onClick={() => refetch()} loading={isFetching}>Refresh Metrics</Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={8}>
          <Card><Statistic title="Workflows Covered" value={summary?.workflowCount ?? 0} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title="Tasks Covered" value={summary?.taskCount ?? 0} /></Card>
        </Col>
        <Col xs={24} md={8}>
          <Card><Statistic title="Recent Logs Included" value={summary?.recentExecutions?.length ?? 0} /></Card>
        </Col>
      </Row>

      <Card>
        <List
          dataSource={schedules}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Button key="preview" type="link" onClick={() => refetch()}>Preview Data</Button>,
                <Tag key="status" color="green">{item.status}</Tag>,
              ]}
            >
              <List.Item.Meta
                avatar={<span className="schedule-icon">{item.icon}</span>}
                title={item.name}
                description={
                  <Space direction="vertical" size={2}>
                    <Typography.Text>{item.cadence}</Typography.Text>
                    <Typography.Text type="secondary">Audience: {item.audience}</Typography.Text>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>

      <Card title="Latest Report Data" style={{ marginTop: 16 }}>
        <List
          dataSource={summary?.recentExecutions ?? []}
          locale={{ emptyText: "No execution logs yet. Run a workflow to generate report data." }}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                title={`${item.workflowName} - ${item.status}`}
                description={`Started ${formatDateTime(item.startedAt)}${item.taskName ? ` | Task: ${item.taskName}` : ""}`}
              />
            </List.Item>
          )}
        />
      </Card>
    </div>
  );
}
