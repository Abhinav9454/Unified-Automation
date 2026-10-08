import { Button, Card, Col, Form, Input, Row, Select, Space, Statistic, Table, Tag, Typography, message } from "antd";
import { CopyOutlined, MailOutlined, SafetyCertificateOutlined, StopOutlined, TeamOutlined } from "@ant-design/icons";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useCreateWorkspaceInviteMutation, useGetWorkspaceInvitesQuery, useRevokeWorkspaceInviteMutation } from "../../services/securityService";
import { formatDateTime } from "../../utils/formatters";

export default function Invites() {
  const [form] = Form.useForm();
  const { data, isLoading } = useGetWorkspaceInvitesQuery();
  const [createInvite, { isLoading: isCreating }] = useCreateWorkspaceInviteMutation();
  const [revokeInvite, { isLoading: isRevoking }] = useRevokeWorkspaceInviteMutation();
  const invites = data?.data ?? [];
  const pendingCount = invites.filter((invite) => invite.status === "PENDING").length;
  const acceptedCount = invites.filter((invite) => invite.status === "ACCEPTED").length;
  const expiredCount = invites.filter((invite) => invite.status === "EXPIRED").length;

  const handleSubmit = async (values: { email: string; roleName: string }) => {
    try {
      const response = await createInvite(values).unwrap();
      form.resetFields();
      await navigator.clipboard.writeText(response.data.inviteUrl);
      message.success("Invite create ho gaya. Link clipboard me copy bhi kar diya.");
    } catch (error) {
      const fallback = "Invite create nahi ho paya.";
      const apiMessage =
        typeof error === "object" && error !== null && "data" in error && typeof (error as { data?: unknown }).data === "object"
          ? ((error as { data?: { message?: string } }).data?.message ?? fallback)
          : fallback;
      message.error(apiMessage);
    }
  };

  const handleCopy = async (inviteUrl: string) => {
    await navigator.clipboard.writeText(inviteUrl);
    message.success("Invite link copied.");
  };

  const handleRevoke = async (id: number) => {
    try {
      await revokeInvite(id).unwrap();
      message.success("Invite revoked.");
    } catch {
      message.error("Invite revoke nahi ho paya.");
    }
  };

  if (isLoading && !data) {
    return <PageSkeleton variant="split" />;
  }

  return (
    <div>
      <div className="page-title-row">
        <div>
          <Typography.Title level={2}>Workspace Invites</Typography.Title>
          <Typography.Text type="secondary">
            Invite teammates into your workspace with scoped roles and shareable onboarding links.
          </Typography.Text>
        </div>
      </div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={8}>
          <Card className="metric-card">
            <Statistic title="Pending invites" value={pendingCount} prefix={<MailOutlined />} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card">
            <Statistic title="Accepted invites" value={acceptedCount} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="metric-card">
            <Statistic title="Expired invites" value={expiredCount} prefix={<SafetyCertificateOutlined />} />
          </Card>
        </Col>
      </Row>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card className="ops-card" title="Invite Member">
            <Typography.Paragraph type="secondary" style={{ marginBottom: 18 }}>
              Create a secure invite link. New members can join directly with the assigned workspace role.
            </Typography.Paragraph>
            <Form form={form} layout="vertical" onFinish={handleSubmit}>
              <Form.Item
                label="Email"
                name="email"
                rules={[{ required: true, type: "email", message: "Valid email dalo" }]}
              >
                <Input placeholder="teammate@company.com" />
              </Form.Item>
              <Form.Item
                label="Role"
                name="roleName"
                initialValue="ROLE_USER"
                rules={[{ required: true, message: "Role select karo" }]}
              >
                <Select
                  options={[
                    { label: "Workspace Admin (Full Control)", value: "ROLE_ADMIN" },
                    { label: "Workflow Editor (Build & Run)", value: "ROLE_EDITOR" },
                    { label: "Workflow Viewer (Read-only)", value: "ROLE_VIEWER" },
                    { label: "Workspace Member", value: "ROLE_USER" },
                  ]}
                />
              </Form.Item>
              <Button htmlType="submit" type="primary" icon={<MailOutlined />} loading={isCreating} block>
                Send Invite
              </Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card className="ops-card" title="Pending Invites">
            <Table
              loading={isLoading}
              rowKey="id"
              dataSource={invites}
              locale={{ emptyText: "No workspace invites yet." }}
              columns={[
                { title: "Email", dataIndex: "email" },
                {
                  title: "Role",
                  dataIndex: "roleName",
                  render: (value) => {
                    const color =
                      value === "ROLE_ADMIN"
                        ? "blue"
                        : value === "ROLE_EDITOR"
                        ? "purple"
                        : value === "ROLE_VIEWER"
                        ? "orange"
                        : "default";
                    const label =
                      value === "ROLE_ADMIN"
                        ? "Admin"
                        : value === "ROLE_EDITOR"
                        ? "Editor"
                        : value === "ROLE_VIEWER"
                        ? "Viewer"
                        : "Member";
                    return <Tag color={color}>{label}</Tag>;
                  },
                },
                {
                  title: "Status",
                  dataIndex: "status",
                  render: (value) => <Tag color={value === "PENDING" ? "gold" : value === "REVOKED" ? "red" : value === "ACCEPTED" ? "green" : "default"}>{value}</Tag>,
                },
                { title: "Invited by", dataIndex: "invitedByUsername" },
                { title: "Created", dataIndex: "createdAt", render: formatDateTime },
                { title: "Expires", dataIndex: "expiresAt", render: (value) => value ? formatDateTime(value) : "-" },
                {
                  title: "Actions",
                  render: (_, record) => (
                    <Space>
                      <Button icon={<CopyOutlined />} onClick={() => handleCopy(record.inviteUrl)}>Copy Link</Button>
                      <Button
                        danger
                        icon={<StopOutlined />}
                        loading={isRevoking}
                        disabled={record.status !== "PENDING"}
                        onClick={() => handleRevoke(record.id)}
                      >
                        Revoke
                      </Button>
                    </Space>
                  ),
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
