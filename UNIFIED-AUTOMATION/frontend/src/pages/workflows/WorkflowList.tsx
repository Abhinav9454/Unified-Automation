import { AppstoreAddOutlined, CheckCircleOutlined, CopyOutlined, DeleteOutlined, DownloadOutlined, DownOutlined, EditOutlined, EyeOutlined, FileSearchOutlined, FileTextOutlined, InboxOutlined, PlayCircleOutlined, PlusOutlined, SafetyCertificateOutlined, SendOutlined, UploadOutlined } from "@ant-design/icons";
import { App, Button, Card, Dropdown, Empty, Input, Modal, Segmented, Space, Table, Tag, Timeline, Typography, Upload } from "antd";
import type { MenuProps } from "antd";
import type { UploadProps } from "antd";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useWorkflowExecutionSocket } from "../../hooks/useWorkflowExecutionSocket";
import { useRequestExecutionMutation } from "../../services/approvalService";
import {
  useDeleteWorkflowMutation,
  useDuplicateWorkflowMutation,
  useExecuteWorkflowMutation,
  useGetWorkflowsQuery,
  useUpdateWorkflowStatusMutation,
  useLazyExportWorkflowQuery,
  useExportWorkflowBatchMutation,
  useImportWorkflowBundleMutation,
} from "../../services/workflowService";
import type { Workflow, WorkflowExecutionEvent, WorkflowExecutionResult, WorkflowStatus } from "../../types/workflow";
import { ROUTES } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatters";
import emptyWorkflows from "../../assets/empty-workflows.svg";

export default function WorkflowList() {
  const navigate = useNavigate();
  const { message, modal } = App.useApp();
  const { data, isFetching } = useGetWorkflowsQuery();
  const [triggerExportSingle] = useLazyExportWorkflowQuery();
  const [exportBatch, { isLoading: exportingBatch }] = useExportWorkflowBatchMutation();
  const [importWorkflowBundle, { isLoading: importingBundle }] = useImportWorkflowBundleMutation();
  const [deleteWorkflow] = useDeleteWorkflowMutation();
  const [duplicateWorkflow, { isLoading: duplicating }] = useDuplicateWorkflowMutation();
  const [executeWorkflow] = useExecuteWorkflowMutation();
  const [updateWorkflowStatus, { isLoading: updatingStatus }] = useUpdateWorkflowStatusMutation();
  const [requestExecution, { isLoading: requestingExecution }] = useRequestExecutionMutation();
  const [executionModalOpen, setExecutionModalOpen] = useState(false);
  const [executionStatus, setExecutionStatus] = useState("Waiting to start...");
  const [lastExecution, setLastExecution] = useState<WorkflowExecutionResult | null>(null);
  const [executionEvents, setExecutionEvents] = useState<WorkflowExecutionEvent[]>([]);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importTab, setImportTab] = useState<"file" | "paste">("file");
  const [pasteJson, setPasteJson] = useState("");
  const [parsedPreview, setParsedPreview] = useState<{ count: number; titles: string[]; raw: unknown } | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [selectedWorkflowForRequest, setSelectedWorkflowForRequest] = useState<Workflow | null>(null);
  const [requestPayload, setRequestPayload] = useState("");
  const { connect, disconnect } = useWorkflowExecutionSocket();

  if (isFetching && !data?.data) {
    return <PageSkeleton variant="table" />;
  }

  const runWorkflow = async (id: number) => {
    setExecutionModalOpen(true);
    setLastExecution(null);
    setExecutionEvents([]);
    setExecutionStatus("Dispatching execution request...");
    connect(id, (event) => {
      setExecutionEvents((items) => [...items, event]);
      setExecutionStatus(`${event.taskName ?? "Workflow"}: ${event.message}`);
    });
    try {
      const result = await executeWorkflow(id).unwrap();
      setLastExecution(result.data);
      setExecutionStatus(result.data.message);
      if (result.data.status === "SUCCESS") {
        message.success("Workflow execution completed");
      } else if (result.data.status === "PAUSED") {
        message.warning(result.data.message || "Workflow paused");
      } else {
        message.error(result.data.message || "Workflow execution failed");
      }
    } catch {
      setExecutionStatus("Execution failed");
      message.error("Workflow execution failed");
    } finally {
      disconnect();
    }
  };

  const confirmDelete = (id: number) => {
    modal.confirm({
      title: "Delete workflow?",
      content: "This will remove the workflow and its tasks.",
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteWorkflow(id).unwrap();
        message.success("Workflow deleted");
      },
    });
  };

  const cloneWorkflow = async (id: number) => {
    try {
      const response = await duplicateWorkflow(id).unwrap();
      message.success("Workflow duplicated as a draft");
      navigate(`/workflows/${response.data.id}/edit`);
    } catch {
      message.error("Workflow could not be duplicated");
    }
  };

  const openRequestModal = (workflow: Workflow) => {
    setSelectedWorkflowForRequest(workflow);
    setRequestPayload(
      JSON.stringify(
        {
          workflowName: workflow.name,
          requestedAt: new Date().toISOString(),
          parameters: { sampleKey: "sampleValue" },
        },
        null,
        2
      )
    );
    setRequestModalOpen(true);
  };

  const handleRequestSubmit = async () => {
    if (!selectedWorkflowForRequest) return;
    try {
      await requestExecution({
        workflowId: selectedWorkflowForRequest.id,
        inputPayload: requestPayload.trim() || undefined,
      }).unwrap();
      message.success("Workflow execution request submitted to Admin for verification and approval!");
      setRequestModalOpen(false);
      setSelectedWorkflowForRequest(null);
    } catch {
      message.error("Failed to submit request to Admin");
    }
  };

  const changeStatus = async (id: number, status: WorkflowStatus) => {
    try {
      await updateWorkflowStatus({ id, status }).unwrap();
      message.success(`Workflow moved to ${status}`);
    } catch {
      message.error("Workflow status could not be updated");
    }
  };

  const runBulkStatusUpdate = async (status: WorkflowStatus) => {
    try {
      await Promise.all(selectedRowKeys.map((id) => updateWorkflowStatus({ id: Number(id), status }).unwrap()));
      message.success(`${selectedRowKeys.length} workflows moved to ${status}`);
      setSelectedRowKeys([]);
    } catch {
      message.error("Bulk workflow status update failed");
    }
  };

  const runBulkDelete = () => {
    modal.confirm({
      title: "Delete selected workflows?",
      content: `This will remove ${selectedRowKeys.length} workflows and their tasks.`,
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await Promise.all(selectedRowKeys.map((id) => deleteWorkflow(Number(id)).unwrap()));
          message.success(`${selectedRowKeys.length} workflows deleted`);
          setSelectedRowKeys([]);
        } catch {
          message.error("Bulk delete failed");
        }
      },
    });
  };

  const statusMenu = (workflow: Workflow): MenuProps["items"] =>
    (["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"] as WorkflowStatus[]).map((status) => ({
      key: status,
      label: status,
      disabled: workflow.status === status,
      onClick: () => changeStatus(workflow.id, status),
    }));

  const handleExportSingle = async (workflow: Workflow) => {
    try {
      const res = await triggerExportSingle(workflow.id).unwrap();
      const payload = res.data;
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${workflow.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "workflow"}-blueprint.json`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(`Exported "${workflow.name}" blueprint`);
    } catch {
      message.error("Failed to export workflow blueprint");
    }
  };

  const runBulkExport = async () => {
    if (!selectedRowKeys.length) return;
    try {
      const res = await exportBatch(selectedRowKeys.map(Number)).unwrap();
      const bundle = res.data;
      const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `unified-workflows-bundle-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      message.success(`Exported ${bundle.totalWorkflows} workflows in bundle`);
    } catch {
      message.error("Failed to export workflow batch");
    }
  };

  const inspectJson = (content: string) => {
    try {
      const parsed = JSON.parse(content);
      let count = 0;
      let titles: string[] = [];
      if (Array.isArray(parsed)) {
        count = parsed.length;
        titles = parsed.map((p: any, idx: number) => p?.name || `Workflow #${idx + 1}`);
      } else if (parsed && Array.isArray(parsed.workflows)) {
        count = parsed.workflows.length;
        titles = parsed.workflows.map((p: any, idx: number) => p?.name || `Workflow #${idx + 1}`);
      } else if (parsed && typeof parsed === "object") {
        count = 1;
        titles = [parsed.name || "Custom Workflow"];
      }
      if (count > 0) {
        setParsedPreview({ count, titles, raw: parsed });
        return true;
      }
      setParsedPreview(null);
      return false;
    } catch {
      setParsedPreview(null);
      return false;
    }
  };

  const handleFileUpload: UploadProps["beforeUpload"] = async (file) => {
    try {
      const text = await file.text();
      const ok = inspectJson(text);
      if (!ok) {
        message.error("Selected file is not valid JSON.");
      } else {
        message.success(`Parsed ${file.name} successfully. Preview ready!`);
      }
    } catch {
      message.error("Failed to read file.");
    }
    return Upload.LIST_IGNORE;
  };

  const handlePasteChange = (val: string) => {
    setPasteJson(val);
    if (val.trim()) {
      inspectJson(val);
    } else {
      setParsedPreview(null);
    }
  };

  const executeImport = async () => {
    if (!parsedPreview?.raw) {
      message.warning("Please upload a file or paste valid JSON first.");
      return;
    }
    try {
      const result = await importWorkflowBundle(parsedPreview.raw).unwrap();
      message.success(`Successfully imported ${result.data.length} workflow(s)!`);
      setImportModalOpen(false);
      setParsedPreview(null);
      setPasteJson("");
    } catch (err: any) {
      message.error(err?.data?.message || "Import failed. Please check your JSON format.");
    }
  };

  return (
    <div>
      <div className="page-title-row">
        <Space direction="vertical" size={4}>
          <Typography.Title level={2}>Workflows</Typography.Title>
          {selectedRowKeys.length ? (
            <Typography.Text type="secondary">{selectedRowKeys.length} selected</Typography.Text>
          ) : null}
        </Space>
        <Space>
          {selectedRowKeys.length ? (
            <>
              <Button
                icon={<DownloadOutlined />}
                loading={exportingBatch}
                onClick={runBulkExport}
              >
                Export Selected ({selectedRowKeys.length})
              </Button>
              <Button loading={updatingStatus} onClick={() => void runBulkStatusUpdate("ACTIVE")}>Activate</Button>
              <Button loading={updatingStatus} onClick={() => void runBulkStatusUpdate("PAUSED")}>Pause</Button>
              <Button danger onClick={runBulkDelete}>Delete Selected</Button>
            </>
          ) : null}
          <Button icon={<AppstoreAddOutlined />} onClick={() => navigate(ROUTES.templates)}>
            Browse Templates
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => setImportModalOpen(true)}>Import Model</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate(ROUTES.workflowNew)}>
            New Workflow
          </Button>
        </Space>
      </div>
      <Table<Workflow>
        loading={isFetching}
        rowKey="id"
        dataSource={data?.data ?? []}
        rowSelection={{
          selectedRowKeys,
          onChange: setSelectedRowKeys,
        }}
        locale={{
          emptyText: (
            <Empty
              image={<img src={emptyWorkflows} alt="No workflows" className="empty-illustration" />}
              description="No workflows yet. Create your first automation pipeline or pick a pre-built blueprint."
            >
              <Space>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate(ROUTES.workflowNew)}>
                  Create Blank
                </Button>
                <Button icon={<AppstoreAddOutlined />} onClick={() => navigate(ROUTES.templates)}>
                  Browse Templates
                </Button>
              </Space>
            </Empty>
          ),
        }}
        columns={[
          { title: "Name", dataIndex: "name" },
          {
            title: "Status",
            dataIndex: "status",
            render: (status) => <Tag color={status === "ACTIVE" ? "green" : status === "PAUSED" ? "orange" : "blue"}>{status}</Tag>,
          },
          { title: "Created At", dataIndex: "createdAt", render: formatDateTime },
          {
            title: "Actions",
            render: (_, record) => (
              <Space wrap>
                <Button icon={<EyeOutlined />} onClick={() => navigate(`/workflows/${record.id}`)}>View</Button>
                <Button icon={<EditOutlined />} onClick={() => navigate(`/workflows/${record.id}/edit`)}>Edit</Button>
                <Button icon={<DownloadOutlined />} onClick={() => void handleExportSingle(record)}>Export</Button>
                <Button icon={<CopyOutlined />} loading={duplicating} onClick={() => cloneWorkflow(record.id)}>Duplicate</Button>
                <Dropdown menu={{ items: statusMenu(record) }} trigger={["click"]}>
                  <Button loading={updatingStatus}>Status <DownOutlined /></Button>
                </Dropdown>
                <Button icon={<PlayCircleOutlined />} onClick={() => navigate(`/workflows/${record.id}/execute`)}>Monitor</Button>
                <Button icon={<FileSearchOutlined />} onClick={() => navigate(`/workflows/${record.id}/logs`)}>Logs</Button>
                <Button icon={<PlayCircleOutlined />} onClick={() => runWorkflow(record.id)}>Run</Button>
                <Button icon={<SafetyCertificateOutlined />} onClick={() => openRequestModal(record)}>Submit to Admin</Button>
                <Button danger icon={<DeleteOutlined />} onClick={() => confirmDelete(record.id)}>Delete</Button>
              </Space>
            ),
          },
        ]}
      />
      <Modal
        title={
          <Space>
            <SafetyCertificateOutlined style={{ color: "#4f46e5" }} />
            <span>Submit Execution Request to Admin</span>
          </Space>
        }
        open={requestModalOpen}
        onCancel={() => {
          setRequestModalOpen(false);
          setSelectedWorkflowForRequest(null);
        }}
        footer={[
          <Button key="cancel" onClick={() => setRequestModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="submit"
            type="primary"
            icon={<SendOutlined />}
            loading={requestingExecution}
            onClick={handleRequestSubmit}
          >
            Submit for Admin Review
          </Button>,
        ]}
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <Typography.Paragraph type="secondary">
            Workflow: <Typography.Text strong>{selectedWorkflowForRequest?.name}</Typography.Text>
            <br />
            This request will be sent to the Admin Review & Approval queue. The Admin can inspect your payload, verify everything is valid, and execute the workflow.
          </Typography.Paragraph>

          <div>
            <Typography.Text strong style={{ display: "block", marginBottom: 6 }}>
              Input Payload (JSON):
            </Typography.Text>
            <Input.TextArea
              rows={8}
              value={requestPayload}
              onChange={(e) => setRequestPayload(e.target.value)}
              placeholder="Enter JSON payload to submit..."
              style={{
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                fontSize: 13,
              }}
            />
          </div>
        </Space>
      </Modal>
      <Modal
        title="Workflow Execution"
        open={executionModalOpen}
        onCancel={() => {
          disconnect();
          setExecutionModalOpen(false);
        }}
        footer={<Button onClick={() => {
          disconnect();
          setExecutionModalOpen(false);
        }}>Close</Button>}
      >
        <Space direction="vertical" style={{ width: "100%" }}>
          {lastExecution && (
            <Tag color={lastExecution.status === "SUCCESS" ? "green" : lastExecution.status === "PAUSED" ? "gold" : "red"}>
              {lastExecution.status}
            </Tag>
          )}
          <Typography.Paragraph>{executionStatus}</Typography.Paragraph>
          <Timeline
            items={executionEvents.map((event) => ({
              color: event.status === "SUCCESS" ? "green" : event.status === "FAILED" ? "red" : event.status === "PAUSED" ? "gold" : "blue",
              children: `${event.taskName ?? "Workflow"} - ${event.status} - ${event.message}`,
            }))}
          />
          {lastExecution && (
            <Button type="link" onClick={() => navigate(`/workflows/${lastExecution.workflowId}/logs`)}>
              Open execution logs
            </Button>
          )}
        </Space>
      </Modal>
      <Modal
        title={
          <Space>
            <UploadOutlined style={{ color: "#4f46e5" }} />
            <span>Import Workflow Blueprint / Bundle</span>
          </Space>
        }
        open={importModalOpen}
        onCancel={() => {
          setImportModalOpen(false);
          setParsedPreview(null);
          setPasteJson("");
        }}
        width={640}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setImportModalOpen(false);
              setParsedPreview(null);
              setPasteJson("");
            }}
          >
            Cancel
          </Button>,
          <Button
            key="import"
            type="primary"
            icon={<UploadOutlined />}
            loading={importingBundle}
            disabled={!parsedPreview}
            onClick={executeImport}
          >
            {parsedPreview ? `Import ${parsedPreview.count} Workflow(s)` : "Import"}
          </Button>,
        ]}
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <Segmented
            block
            value={importTab}
            onChange={(val) => setImportTab(val as "file" | "paste")}
            options={[
              { label: "Upload JSON File", value: "file", icon: <InboxOutlined /> },
              { label: "Paste JSON Code", value: "paste", icon: <FileTextOutlined /> },
            ]}
          />

          {importTab === "file" ? (
            <Upload.Dragger
              accept="application/json,.json"
              maxCount={1}
              showUploadList={false}
              beforeUpload={handleFileUpload}
            >
              <p className="ant-upload-drag-icon"><InboxOutlined style={{ color: "#4f46e5" }} /></p>
              <p className="ant-upload-text">Click or drag a workflow JSON blueprint or batch bundle file here</p>
              <p className="ant-upload-hint">
                Supports single workflow blueprints, workflow arrays, and multi-workflow export bundles.
              </p>
            </Upload.Dragger>
          ) : (
            <div>
              <Typography.Text type="secondary" style={{ display: "block", marginBottom: 6 }}>
                Paste single workflow blueprint, array of workflows, or bundle JSON:
              </Typography.Text>
              <Input.TextArea
                rows={9}
                value={pasteJson}
                onChange={(e) => handlePasteChange(e.target.value)}
                placeholder='{\n  "name": "My Automation",\n  "definition": { "nodes": [...], "edges": [...] }\n}'
                style={{
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  fontSize: 12,
                }}
              />
            </div>
          )}

          {parsedPreview ? (
            <Card
              size="small"
              style={{
                background: "#f8faff",
                borderColor: "#6366f1",
                borderRadius: 8,
              }}
            >
              <Space direction="vertical" style={{ width: "100%" }} size="small">
                <Space>
                  <CheckCircleOutlined style={{ color: "#10b981", fontSize: 16 }} />
                  <Typography.Text strong>
                    Blueprint Validated & Ready to Import:
                  </Typography.Text>
                  <Tag color="purple">{parsedPreview.count} Workflow(s)</Tag>
                </Space>
                <div style={{ marginTop: 4 }}>
                  <Typography.Text type="secondary" style={{ fontSize: 12, display: "block" }}>
                    Workflows to be created as DRAFT:
                  </Typography.Text>
                  <Space wrap style={{ marginTop: 4 }}>
                    {parsedPreview.titles.map((name, idx) => (
                      <Tag key={idx} color="blue">
                        {name}
                      </Tag>
                    ))}
                  </Space>
                </div>
              </Space>
            </Card>
          ) : null}
        </Space>
      </Modal>
    </div>
  );
}
