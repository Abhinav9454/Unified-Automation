import { Card, Col, Progress, Row, Statistic, Table, Tag, Typography } from "antd";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useGetUsersQuery } from "../../services/userService";
import type { RoleName, User } from "../../types/user";

const roles: Array<{ role: RoleName; label: string; description: string; access: string[] }> = [
  {
    role: "ROLE_USER",
    label: "Standard User",
    description: "Can use workspace automation features and manage their own profile.",
    access: ["Dashboard", "Workflows", "Tasks", "Reports", "Credentials", "Approvals"],
  },
  {
    role: "ROLE_EDITOR",
    label: "Workflow Editor",
    description: "Can design, configure, test, and execute automations. Cannot modify team billing or members.",
    access: ["Workflow Designer", "Task Builder", "Execution Replay", "Debugger", "Dry Runs"],
  },
  {
    role: "ROLE_VIEWER",
    label: "Workflow Viewer",
    description: "Read-only access to view workflows, executions, logs, and analytics.",
    access: ["View Workflows", "Execution Logs", "Analytics & Reports (Read-Only)"],
  },
  {
    role: "ROLE_ADMIN",
    label: "Workspace Admin",
    description: "Can manage users, invites, settings, credentials, and all automations within the tenant.",
    access: ["All user features", "Invite Teammates", "User Management", "API Keys", "System Settings", "Audit Logs"],
  },
  {
    role: "ROLE_SUPER_ADMIN",
    label: "Super Admin",
    description: "Full platform-wide authority across all tenant organizations.",
    access: ["Platform-wide Management", "Cross-tenant visibility", "All features"],
  },
];

export default function RoleManagement() {
  const { data, isFetching } = useGetUsersQuery();
  const users = data?.data ?? [];
  if (isFetching && !data?.data) {
    return <PageSkeleton variant="table" />;
  }
  const totalUsers = users.length;
  const roleRows = roles.map((role) => {
    const assignedUsers = users.filter((user) => user.roles.includes(role.role));
    return {
      ...role,
      assignedUsers,
      assignedCount: assignedUsers.length,
      coverage: totalUsers ? Math.round((assignedUsers.length / totalUsers) * 100) : 0,
    };
  });

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>Roles</Typography.Title>
          <Typography.Text type="secondary">
            Role coverage and access matrix for the current tenant boundary.
          </Typography.Text>
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {roleRows.map((role) => (
          <Col xs={24} md={8} key={role.role}>
            <Card className="metric-card">
              <Statistic title={role.label} value={role.assignedCount} suffix="users" />
              <Progress percent={role.coverage} showInfo={false} strokeColor={role.role === "ROLE_SUPER_ADMIN" ? "#7c3aed" : "#0f766e"} />
            </Card>
          </Col>
        ))}
      </Row>

      <Card className="ops-card" title="Access Matrix">
        <Table
          rowKey="role"
          loading={isFetching}
          dataSource={roleRows}
          pagination={false}
          expandable={{
            expandedRowRender: (record) => (
              <Table<User>
                size="small"
                rowKey="id"
                dataSource={record.assignedUsers}
                pagination={false}
                locale={{ emptyText: "No users currently have this role" }}
                columns={[
                  { title: "Username", dataIndex: "username" },
                  { title: "Email", dataIndex: "email" },
                  { title: "Company", dataIndex: "organizationName" },
                  {
                    title: "Enabled",
                    dataIndex: "enabled",
                    render: (enabled) => <Tag color={enabled ? "green" : "red"}>{enabled ? "YES" : "NO"}</Tag>,
                  },
                ]}
              />
            ),
          }}
          columns={[
            {
              title: "Role",
              dataIndex: "role",
              render: (value: RoleName, record) => (
                <div>
                  <Tag color={value === "ROLE_SUPER_ADMIN" ? "purple" : value === "ROLE_ADMIN" ? "blue" : "green"}>{value}</Tag>
                  <Typography.Text strong>{record.label}</Typography.Text>
                </div>
              ),
            },
            { title: "Description", dataIndex: "description" },
            {
              title: "Access",
              dataIndex: "access",
              render: (access: string[]) => access.map((item) => <Tag key={item}>{item}</Tag>),
            },
            { title: "Assigned Users", dataIndex: "assignedCount" },
          ]}
        />
      </Card>
    </div>
  );
}
