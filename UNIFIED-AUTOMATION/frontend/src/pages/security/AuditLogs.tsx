import { Button, Card, Table, Tag, Typography, message } from "antd";
import { DownloadOutlined } from "@ant-design/icons";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useAppSelector } from "../../store/hooks";
import { axiosInstance } from "../../services/api";
import { useGetAuditLogsQuery } from "../../services/securityService";

export default function AuditLogs() {
  const { data, isLoading } = useGetAuditLogsQuery();
  const token = useAppSelector((state) => state.auth.accessToken);

  const handleExport = async () => {
    try {
      const response = await axiosInstance.get("/audit-logs/export", {
        responseType: "blob",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: "text/csv;charset=utf-8;" }));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `unified-automation-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      message.success("Audit log CSV downloaded.");
    } catch {
      message.error("Audit log export nahi ho paya.");
    }
  };

  if (isLoading && !data) {
    return <PageSkeleton variant="table" />;
  }

  return (
    <div>
      <div className="page-title-row">
        <Typography.Title level={2}>Audit Logs</Typography.Title>
        <Button icon={<DownloadOutlined />} onClick={handleExport}>Export CSV</Button>
      </div>
      <Card className="ops-card">
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={data?.data ?? []}
          columns={[
            { title: "Actor", dataIndex: "actorUsername" },
            { title: "Action", dataIndex: "action", render: (value) => <Tag>{value}</Tag> },
            { title: "Target", render: (_, record) => `${record.targetType}:${record.targetId ?? "-"}` },
            { title: "Metadata", dataIndex: "metadata" },
            { title: "Time", dataIndex: "createdAt" },
          ]}
        />
      </Card>
    </div>
  );
}
