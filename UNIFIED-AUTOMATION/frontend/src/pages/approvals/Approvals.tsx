import {
  CheckCircleOutlined,
  CheckOutlined,
  CloseCircleOutlined,
  CloseOutlined,
  CopyOutlined,
  EyeOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Input,
  Modal,
  Row,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useAuth } from "../../hooks/useAuth";
import {
  useDecideApprovalMutation,
  useGetApprovalsQuery,
  useGetPendingCountsQuery,
} from "../../services/approvalService";
import {
  useApproveUserMutation,
  useGetPendingUsersQuery,
  useRejectUserMutation,
} from "../../services/userService";
import type { ApprovalRequest } from "../../types/approval";
import type { User } from "../../types/user";
import { formatDateTime } from "../../utils/formatters";

const { Text, Title, Paragraph } = Typography;

export default function Approvals() {
  const { message } = App.useApp();
  const { isAdmin, user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "requests";

  // Polling every 10s for real-time live connection to user requests
  const { data: approvalsData, isFetching: isFetchingApprovals, refetch: refetchApprovals } = useGetApprovalsQuery(undefined, {
    pollingInterval: 10000,
  });

  const { data: pendingUsersData, isFetching: isFetchingUsers, refetch: refetchUsers } = useGetPendingUsersQuery(undefined, {
    pollingInterval: 10000,
    skip: !isAdmin,
  });

  const { data: countsData } = useGetPendingCountsQuery(undefined, {
    pollingInterval: 10000,
    skip: !currentUser,
  });

  const [decideApproval, { isLoading: isDeciding }] = useDecideApprovalMutation();
  const [approveUser, { isLoading: isApprovingUser }] = useApproveUserMutation();
  const [rejectUser, { isLoading: isRejectingUser }] = useRejectUserMutation();

  // Inspect Modal State
  const [inspectItem, setInspectItem] = useState<ApprovalRequest | null>(null);

  // Reject Modal State
  const [rejectItem, setRejectItem] = useState<ApprovalRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Reject User Modal State
  const [rejectUserItem, setRejectUserItem] = useState<User | null>(null);
  const [rejectUserReason, setRejectUserReason] = useState("");

  const pendingCounts = countsData?.data || { pendingApprovals: 0, pendingUsers: 0, totalPending: 0 };

  const approvals = useMemo(() => approvalsData?.data ?? [], [approvalsData]);
  const pendingUsers = useMemo(() => pendingUsersData?.data ?? [], [pendingUsersData]);

  const handleDecide = async (id: number, approved: boolean, note?: string) => {
    try {
      await decideApproval({
        id,
        approved,
        note: note || (approved ? "Verified and approved by Administrator" : "Rejected by Administrator"),
      }).unwrap();
      message.success(approved ? "Request approved & executed successfully!" : "Request rejected.");
      setRejectItem(null);
      setRejectReason("");
      refetchApprovals();
    } catch {
      message.error("Failed to submit decision. Please try again.");
    }
  };

  const handleApproveUser = async (id: number, username: string) => {
    try {
      await approveUser(id).unwrap();
      message.success(`User ${username} approved and activated!`);
      refetchUsers();
    } catch {
      message.error("Failed to approve user.");
    }
  };

  const handleRejectUser = async () => {
    if (!rejectUserItem) return;
    try {
      await rejectUser({ id: rejectUserItem.id, reason: rejectUserReason || "Declined by administrator" }).unwrap();
      message.info(`Registration request for ${rejectUserItem.username} was declined.`);
      setRejectUserItem(null);
      setRejectUserReason("");
      refetchUsers();
    } catch {
      message.error("Failed to reject user.");
    }
  };

  if (isFetchingApprovals && !approvalsData) {
    return <PageSkeleton variant="table" />;
  }

  return (
    <div className="approvals-center">
      <div className="page-title-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>
            Admin Review & Approval Center
          </Title>
          <Text type="secondary">
            Live monitor: Review, verify, and approve incoming user automation requests and account signups.
          </Text>
        </div>
        <Space>
          <Button
            icon={<ReloadOutlined spin={isFetchingApprovals || isFetchingUsers} />}
            onClick={() => {
              refetchApprovals();
              if (isAdmin) refetchUsers();
              message.info("Refreshed latest requests");
            }}
          >
            Refresh Queue
          </Button>
        </Space>
      </div>

      {/* KPI Stats */}
      {isAdmin && (
        <Row gutter={16} style={{ marginBottom: 20 }}>
          <Col xs={24} sm={8}>
            <Card className="ops-card" style={{ borderRadius: 12 }}>
              <Statistic
                title="Pending Workflow Requests"
                value={pendingCounts.pendingApprovals}
                prefix={<ThunderboltOutlined style={{ color: "#f59e0b" }} />}
                valueStyle={{ color: pendingCounts.pendingApprovals > 0 ? "#f59e0b" : undefined, fontWeight: 700 }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card className="ops-card" style={{ borderRadius: 12 }}>
              <Statistic
                title="Pending User Registrations"
                value={pendingCounts.pendingUsers}
                prefix={<UserAddOutlined style={{ color: "#3b82f6" }} />}
                valueStyle={{ color: pendingCounts.pendingUsers > 0 ? "#3b82f6" : undefined, fontWeight: 700 }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card className="ops-card" style={{ borderRadius: 12 }}>
              <Statistic
                title="Total Action Items"
                value={pendingCounts.totalPending}
                prefix={<CheckCircleOutlined style={{ color: pendingCounts.totalPending > 0 ? "#ef4444" : "#10b981" }} />}
                valueStyle={{ color: pendingCounts.totalPending > 0 ? "#ef4444" : "#10b981", fontWeight: 700 }}
              />
            </Card>
          </Col>
        </Row>
      )}

      <Card className="ops-card" style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setSearchParams({ tab: key })}
          items={[
            {
              key: "requests",
              label: (
                <Space>
                  <ThunderboltOutlined />
                  <span>Automation & Execution Requests</span>
                  {pendingCounts.pendingApprovals > 0 && (
                    <Badge count={pendingCounts.pendingApprovals} size="small" style={{ backgroundColor: "#f59e0b" }} />
                  )}
                </Space>
              ),
              children: (
                <div>
                  <Table<ApprovalRequest>
                    rowKey="id"
                    loading={isFetchingApprovals}
                    dataSource={approvals}
                    pagination={{ pageSize: 10 }}
                    columns={[
                      {
                        title: "ID & Type",
                        dataIndex: "id",
                        width: 140,
                        render: (id, record) => (
                          <Space direction="vertical" size={2}>
                            <Text strong>#{id}</Text>
                            <Tag color={record.requestType === "WORKFLOW_EXECUTION" ? "purple" : "cyan"}>
                              {record.requestType === "WORKFLOW_EXECUTION" ? "Workflow Run" : "Task Approval"}
                            </Tag>
                          </Space>
                        ),
                      },
                      {
                        title: "Workflow",
                        dataIndex: "workflowName",
                        render: (name, record) => (
                          <div>
                            <Text strong style={{ fontSize: 14 }}>{name || "Workflow"}</Text>
                            {record.taskName && (
                              <div style={{ fontSize: 12, color: "#64748b" }}>
                                Task: {record.taskName}
                              </div>
                            )}
                          </div>
                        ),
                      },
                      {
                        title: "Requested By",
                        dataIndex: "requestedByUsername",
                        render: (username, record) => (
                          <Space size={8}>
                            <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: "#0f766e" }} />
                            <div>
                              <Text strong style={{ display: "block", fontSize: 13 }}>
                                {username || record.approverEmail || "User"}
                              </Text>
                              {record.requestedByEmail && (
                                <Text type="secondary" style={{ fontSize: 11 }}>
                                  {record.requestedByEmail}
                                </Text>
                              )}
                            </div>
                          </Space>
                        ),
                      },
                      {
                        title: "Request Data & Payload",
                        dataIndex: "inputPayload",
                        render: (_, record) => (
                          <Button
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={() => setInspectItem(record)}
                          >
                            Inspect Payload
                          </Button>
                        ),
                      },
                      {
                        title: "Status",
                        dataIndex: "status",
                        width: 130,
                        render: (status) => {
                          const isPending = status === "PENDING";
                          const isApproved = status === "APPROVED";
                          return (
                            <Tag
                              color={isPending ? "gold" : isApproved ? "green" : "red"}
                              style={{ fontWeight: 600, padding: "2px 8px" }}
                            >
                              {isPending ? "⏳ PENDING" : isApproved ? "✅ APPROVED" : "❌ REJECTED"}
                            </Tag>
                          );
                        },
                      },
                      {
                        title: "Requested At",
                        dataIndex: "createdAt",
                        width: 160,
                        render: (date) => (date ? formatDateTime(date) : "Recent"),
                      },
                      {
                        title: "Admin Actions",
                        key: "actions",
                        width: 200,
                        render: (_, record) => {
                          const isPending = record.status === "PENDING";
                          if (!isPending) {
                            return (
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                {record.decisionNote ? `"${record.decisionNote}"` : "Completed"}
                              </Text>
                            );
                          }
                          return (
                            <Space size={8}>
                              <Button
                                size="small"
                                type="primary"
                                icon={<CheckOutlined />}
                                loading={isDeciding}
                                style={{ backgroundColor: "#10b981", borderColor: "#10b981" }}
                                onClick={() => handleDecide(record.id, true)}
                              >
                                Approve & Run
                              </Button>
                              <Button
                                size="small"
                                danger
                                icon={<CloseOutlined />}
                                loading={isDeciding}
                                onClick={() => setRejectItem(record)}
                              >
                                Reject
                              </Button>
                            </Space>
                          );
                        },
                      },
                    ]}
                  />
                </div>
              ),
            },
            ...(isAdmin
              ? [
                  {
                    key: "users",
                    label: (
                      <Space>
                        <UserAddOutlined />
                        <span>User Registration Requests</span>
                        {pendingCounts.pendingUsers > 0 && (
                          <Badge count={pendingCounts.pendingUsers} size="small" style={{ backgroundColor: "#3b82f6" }} />
                        )}
                      </Space>
                    ),
                    children: (
                      <div>
                        {pendingUsers.length === 0 ? (
                          <Empty
                            description="No pending user registration requests at the moment."
                            style={{ margin: "40px 0" }}
                          />
                        ) : (
                          <Table<User>
                            rowKey="id"
                            loading={isFetchingUsers}
                            dataSource={pendingUsers}
                            pagination={{ pageSize: 10 }}
                            columns={[
                              {
                                title: "User Profile",
                                key: "profile",
                                render: (_, record) => (
                                  <Space size={10}>
                                    <Avatar src={record.avatarUrl} icon={<UserOutlined />} style={{ backgroundColor: "#3b82f6" }} />
                                    <div>
                                      <Text strong style={{ fontSize: 14 }}>
                                        {record.firstName ? `${record.firstName} ${record.lastName || ""}` : record.username}
                                      </Text>
                                      <div style={{ fontSize: 12, color: "#64748b" }}>@{record.username}</div>
                                    </div>
                                  </Space>
                                ),
                              },
                              {
                                title: "Email",
                                dataIndex: "email",
                              },
                              {
                                title: "Workspace",
                                dataIndex: "organizationName",
                                render: (orgName, record) => (
                                  <div>
                                    <Text strong>{orgName || "Personal"}</Text>
                                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{record.organizationSlug}</div>
                                  </div>
                                ),
                              },
                              {
                                title: "Status",
                                key: "status",
                                render: () => (
                                  <Tag color="orange" style={{ fontWeight: 600 }}>
                                    ⏳ PENDING APPROVAL
                                  </Tag>
                                ),
                              },
                              {
                                title: "Registered At",
                                dataIndex: "createdAt",
                                render: (date) => (date ? formatDateTime(date) : "Recent"),
                              },
                              {
                                title: "Admin Actions",
                                key: "actions",
                                width: 220,
                                render: (_, record) => (
                                  <Space size={8}>
                                    <Button
                                      size="small"
                                      type="primary"
                                      icon={<CheckOutlined />}
                                      loading={isApprovingUser}
                                      style={{ backgroundColor: "#10b981", borderColor: "#10b981" }}
                                      onClick={() => handleApproveUser(record.id, record.username)}
                                    >
                                      Approve & Activate
                                    </Button>
                                    <Button
                                      size="small"
                                      danger
                                      icon={<CloseOutlined />}
                                      loading={isRejectingUser}
                                      onClick={() => setRejectUserItem(record)}
                                    >
                                      Decline
                                    </Button>
                                  </Space>
                                ),
                              },
                            ]}
                          />
                        )}
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Card>

      {/* Inspect Payload & Request Modal */}
      <Modal
        title={`Inspect Request #${inspectItem?.id || ""} - ${inspectItem?.workflowName || "Workflow"}`}
        open={Boolean(inspectItem)}
        onCancel={() => setInspectItem(null)}
        width={680}
        footer={[
          <Button key="close" onClick={() => setInspectItem(null)}>
            Close
          </Button>,
          inspectItem?.status === "PENDING" && (
            <Button
              key="reject"
              danger
              onClick={() => {
                const item = inspectItem;
                setInspectItem(null);
                setRejectItem(item);
              }}
            >
              Reject Request
            </Button>
          ),
          inspectItem?.status === "PENDING" && (
            <Button
              key="approve"
              type="primary"
              style={{ backgroundColor: "#10b981", borderColor: "#10b981" }}
              onClick={() => {
                const item = inspectItem;
                setInspectItem(null);
                handleDecide(item.id, true);
              }}
            >
              Approve & Execute
            </Button>
          ),
        ]}
      >
        {inspectItem && (
          <div>
            <Descriptions size="small" bordered column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Workflow">{inspectItem.workflowName}</Descriptions.Item>
              <Descriptions.Item label="Type">{inspectItem.requestType}</Descriptions.Item>
              <Descriptions.Item label="Requested By">{inspectItem.requestedByUsername || "Unknown"}</Descriptions.Item>
              <Descriptions.Item label="Email">{inspectItem.requestedByEmail || inspectItem.approverEmail || "N/A"}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={inspectItem.status === "PENDING" ? "gold" : inspectItem.status === "APPROVED" ? "green" : "red"}>
                  {inspectItem.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Requested At">{inspectItem.createdAt ? formatDateTime(inspectItem.createdAt) : "Recent"}</Descriptions.Item>
            </Descriptions>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <Text strong>User Request Input Data & Payload:</Text>
              {inspectItem.inputPayload && (
                <Button
                  size="small"
                  type="text"
                  icon={<CopyOutlined />}
                  onClick={() => {
                    navigator.clipboard.writeText(inspectItem.inputPayload || "");
                    message.success("Payload copied to clipboard");
                  }}
                >
                  Copy JSON
                </Button>
              )}
            </div>

            <pre
              style={{
                backgroundColor: "var(--color-bg-container, #0f172a)",
                color: "#38bdf8",
                padding: 14,
                borderRadius: 8,
                maxHeight: 280,
                overflowY: "auto",
                fontSize: 12,
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              {(() => {
                if (!inspectItem.inputPayload) return "{\n  \"message\": \"No custom payload supplied. Default workflow configuration.\"\n}";
                try {
                  const parsed = JSON.parse(inspectItem.inputPayload);
                  return JSON.stringify(parsed, null, 2);
                } catch {
                  return inspectItem.inputPayload;
                }
              })()}
            </pre>
          </div>
        )}
      </Modal>

      {/* Reject Execution Request Modal */}
      <Modal
        title="Reject Automation Request"
        open={Boolean(rejectItem)}
        onCancel={() => {
          setRejectItem(null);
          setRejectReason("");
        }}
        onOk={() => {
          if (rejectItem) {
            handleDecide(rejectItem.id, false, rejectReason);
          }
        }}
        okText="Confirm Reject"
        okButtonProps={{ danger: true, loading: isDeciding }}
      >
        <Paragraph>
          Provide a reason for rejecting this request. The requesting user will be able to see your feedback:
        </Paragraph>
        <Input.TextArea
          rows={3}
          placeholder="e.g. Invalid payload structure, missing required customer details, or parameters incorrect."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>

      {/* Reject User Registration Modal */}
      <Modal
        title={`Decline Registration Request for @${rejectUserItem?.username || ""}`}
        open={Boolean(rejectUserItem)}
        onCancel={() => {
          setRejectUserItem(null);
          setRejectUserReason("");
        }}
        onOk={handleRejectUser}
        okText="Decline Registration"
        okButtonProps={{ danger: true, loading: isRejectingUser }}
      >
        <Paragraph>
          Provide a reason or note for declining this account registration:
        </Paragraph>
        <Input.TextArea
          rows={3}
          placeholder="e.g. Organization verification failed or unauthorized domain."
          value={rejectUserReason}
          onChange={(e) => setRejectUserReason(e.target.value)}
        />
      </Modal>
    </div>
  );
}
