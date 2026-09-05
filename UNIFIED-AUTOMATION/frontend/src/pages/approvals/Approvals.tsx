import { App, Button, Card, Space, Table, Tag, Typography } from "antd";
import { CheckOutlined, CloseOutlined } from "@ant-design/icons";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useDecideApprovalMutation, useGetApprovalsQuery } from "../../services/approvalService";
import type { ApprovalRequest } from "../../types/approval";

export default function Approvals() {
  const { message } = App.useApp();
  const { data, isFetching } = useGetApprovalsQuery();
  const [decideApproval, { isLoading }] = useDecideApprovalMutation();

  if (isFetching && !data?.data) {
    return <PageSkeleton variant="table" />;
  }

  const decide = async (id: number, approved: boolean) => {
    try {
      await decideApproval({ id, approved, note: approved ? "Approved from dashboard" : "Rejected from dashboard" }).unwrap();
      message.success(approved ? "Approval accepted" : "Approval rejected");
    } catch {
      message.error("Decision could not be saved");
    }
  };

  return (
    <div>
      <div className="page-title-row">
        <Typography.Title level={2}>Human Approvals</Typography.Title>
      </div>
      <Card className="ops-card">
        <Table<ApprovalRequest>
          rowKey="id"
          loading={isFetching}
          dataSource={data?.data ?? []}
          columns={[
            { title: "Workflow", dataIndex: "workflowName" },
            { title: "Task", dataIndex: "taskName" },
            { title: "Approver", dataIndex: "approverEmail" },
            {
              title: "Status",
              dataIndex: "status",
              render: (status) => <Tag color={status === "PENDING" ? "gold" : status === "APPROVED" ? "green" : "red"}>{status}</Tag>,
            },
            { title: "Requested", dataIndex: "createdAt" },
            {
              title: "Actions",
              render: (_, record) => (
                <Space>
                  <Button
                    icon={<CheckOutlined />}
                    type="primary"
                    disabled={record.status !== "PENDING"}
                    loading={isLoading}
                    onClick={() => decide(record.id, true)}
                  >
                    Approve
                  </Button>
                  <Button
                    danger
                    icon={<CloseOutlined />}
                    disabled={record.status !== "PENDING"}
                    loading={isLoading}
                    onClick={() => decide(record.id, false)}
                  >
                    Reject
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
