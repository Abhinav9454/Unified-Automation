import {
  ApiOutlined,
  ArrowLeftOutlined,
  BugOutlined,
  CaretRightOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CopyOutlined,
  FileTextOutlined,
  ForkOutlined,
  GithubOutlined,
  MailOutlined,
  MessageOutlined,
  PauseCircleOutlined,
  PauseOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  SlackOutlined,
  StepBackwardOutlined,
  StepForwardOutlined,
  TableOutlined,
  ThunderboltOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Drawer,
  Input,
  List,
  Modal,
  Radio,
  Row,
  Select,
  Slider,
  Space,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactFlow, {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  type Edge,
  type Node,
  type NodeProps,
} from "reactflow";
import "reactflow/dist/style.css";
import { PageSkeleton } from "../../components/common/PageSkeleton";
import { useWorkflowExecutionSocket } from "../../hooks/useWorkflowExecutionSocket";
import { useRequestExecutionMutation } from "../../services/approvalService";
import { useGetWorkflowExecutionsQuery } from "../../services/reportService";
import { useGetTasksByWorkflowQuery } from "../../services/taskService";
import { useExecuteWorkflowMutation, useGetWorkflowQuery } from "../../services/workflowService";
import type { ExecutionLog } from "../../types/report";
import type { Task } from "../../types/task";
import type { WorkflowExecutionEvent, WorkflowExecutionResult } from "../../types/workflow";
import { ROUTES } from "../../utils/constants";
import { formatDateTime, formatDuration } from "../../utils/formatters";

type ExecutionStatus = WorkflowExecutionEvent["status"] | ExecutionLog["status"] | "PENDING";

interface ExecutionNodeData {
  label: string;
  type: string;
  taskId?: number;
  status: ExecutionStatus;
  executionTimeMs?: number | null;
  startedAt?: string | null;
  inputData?: string | null;
  outputData?: string | null;
  errorMessage?: string | null;
  isActiveStep?: boolean;
}

const getNodeIcon = (type: string) => {
  switch (type) {
    case "HTTP":
      return <ApiOutlined />;
    case "WEBHOOK":
      return <ThunderboltOutlined />;
    case "CRON_TRIGGER":
      return <ClockCircleOutlined />;
    case "CONDITION":
    case "LOOP":
      return <ForkOutlined />;
    case "EMAIL":
      return <MailOutlined />;
    case "AI_PROMPT":
    case "AI_SUMMARIZE":
    case "AI_EXTRACT":
      return <RobotOutlined />;
    case "SLACK":
      return <SlackOutlined />;
    case "DISCORD":
      return <MessageOutlined />;
    case "TELEGRAM":
      return <SendOutlined />;
    case "GITHUB":
      return <GithubOutlined />;
    case "GOOGLE_SHEETS":
      return <TableOutlined />;
    default:
      return <FileTextOutlined />;
  }
};

const getStatusBadgeColor = (status: ExecutionStatus) => {
  switch (status) {
    case "SUCCESS":
      return "green";
    case "RUNNING":
      return "processing";
    case "FAILED":
    case "TIMEOUT":
      return "red";
    case "PAUSED":
      return "gold";
    default:
      return "default";
  }
};

function ExecutionGraphNode({ data, selected }: NodeProps<ExecutionNodeData>) {
  const statusClass = `execution-node-${(data.status ?? "PENDING").toLowerCase()}`;
  const activeClass = data.isActiveStep ? "execution-node-active-replay" : "";

  return (
    <div className={`execution-node ${statusClass} ${activeClass} ${selected ? "automation-node-selected" : ""}`}>
      <Handle type="target" position={Position.Left} className="automation-node-handle" />
      <div className="execution-node-header">
        <div className="execution-node-icon">{getNodeIcon(data.type)}</div>
        <div className="execution-node-title-group">
          <span className="execution-node-type-label">{data.type}</span>
          <strong className="execution-node-name" title={data.label}>
            {data.label}
          </strong>
        </div>
      </div>
      <div className="execution-node-footer">
        <span className={`execution-node-badge execution-node-badge-${(data.status ?? "pending").toLowerCase()}`}>
          {data.status === "SUCCESS" && <CheckCircleOutlined />}
          {data.status === "FAILED" && <CloseCircleOutlined />}
          {data.status === "RUNNING" && <ClockCircleOutlined spin />}
          {data.status === "PAUSED" && <PauseCircleOutlined />}
          {data.status ?? "PENDING"}
        </span>
        {data.executionTimeMs !== undefined && data.executionTimeMs !== null ? (
          <span className="execution-node-time">{data.executionTimeMs}ms</span>
        ) : null}
      </div>
      <Handle type="source" position={Position.Right} className="automation-node-handle" />
    </div>
  );
}

export default function WorkflowExecution() {
  const { id } = useParams();
  const workflowId = Number(id);
  const navigate = useNavigate();
  const { message } = App.useApp();

  const { data: workflowData, isLoading: loadingWorkflow } = useGetWorkflowQuery(workflowId);
  const { data: tasksData, isFetching: fetchingTasks } = useGetTasksByWorkflowQuery(workflowId);
  const { data: historyData, refetch: refetchHistory, isFetching: fetchingHistory } = useGetWorkflowExecutionsQuery(workflowId);
  const [executeWorkflow, { isLoading: executing }] = useExecuteWorkflowMutation();
  const [requestExecution, { isLoading: submittingApproval }] = useRequestExecutionMutation();
  const { connect, disconnect } = useWorkflowExecutionSocket();

  const [liveEvents, setLiveEvents] = useState<WorkflowExecutionEvent[]>([]);
  const [lastResult, setLastResult] = useState<WorkflowExecutionResult | null>(null);

  // Replay & Debugger State
  const [replayStep, setReplayStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [selectedNodeData, setSelectedNodeData] = useState<ExecutionNodeData | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);

  // Custom Debugger Modal
  const [debugModalOpen, setDebugModalOpen] = useState<boolean>(false);
  const [customPayload, setCustomPayload] = useState<string>(
    JSON.stringify(
      {
        orderId: 1042,
        customer: "Acme Corp",
        status: "approved",
        total: 249.5,
        items: [{ id: 1, name: "API Subscription", qty: 1 }],
      },
      null,
      2
    )
  );

  const workflow = workflowData?.data;
  const tasks: Task[] = useMemo(() => tasksData?.data ?? [], [tasksData]);
  const history: ExecutionLog[] = useMemo(() => historyData?.data ?? [], [historyData]);

  // Group execution history into runs by workflow root log
  const executionRuns = useMemo(() => {
    const rootLogs = history.filter((log) => !log.taskId);
    if (!rootLogs.length && history.length) {
      return [{ id: 0, label: "Latest Recorded Run", log: history[0] }];
    }
    return rootLogs.map((log, index) => ({
      id: log.id,
      label: `Run #${rootLogs.length - index} · ${log.status} · ${formatDateTime(log.startedAt)} (${formatDuration(log.executionTimeMs)})`,
      log,
    }));
  }, [history]);

  const [selectedRunId, setSelectedRunId] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (executionRuns.length && selectedRunId === undefined) {
      setSelectedRunId(executionRuns[0].id);
    }
  }, [executionRuns, selectedRunId]);

  // WebSocket live updates
  useEffect(() => {
    if (!workflowId) {
      return;
    }
    const dispose = connect(workflowId, (event) => {
      setLiveEvents((current) => [event, ...current].slice(0, 30));
      void refetchHistory();
    });
    return () => {
      dispose();
      disconnect();
    };
  }, [connect, disconnect, refetchHistory, workflowId]);

  // Task execution logs for current view/run
  const activeRunLogs = useMemo(() => {
    return history.filter((log) => log.taskId !== null && log.taskId !== undefined);
  }, [history]);

  // Build the execution steps timeline
  const executionSteps = useMemo(() => {
    return tasks.map((task) => {
      const taskLog = activeRunLogs.find((l) => l.taskId === task.id);
      const liveEvent = liveEvents.find((e) => e.taskId === task.id);
      const status: ExecutionStatus = liveEvent?.status ?? taskLog?.status ?? "PENDING";
      return {
        task,
        status,
        executionTimeMs: taskLog?.executionTimeMs,
        startedAt: taskLog?.startedAt,
        inputData: taskLog?.inputData ?? task.config,
        outputData: taskLog?.outputData,
        errorMessage: taskLog?.errorMessage,
      };
    });
  }, [activeRunLogs, liveEvents, tasks]);

  const maxSteps = executionSteps.length;

  // ReactFlow node definitions for visual canvas
  const nodeTypes = useMemo(() => ({ executionNode: ExecutionGraphNode }), []);

  const { graphNodes, graphEdges } = useMemo(() => {
    // Check if definition has saved ReactFlow nodes
    let initialNodes: Node<ExecutionNodeData>[] = [];
    let initialEdges: Edge[] = [];

    if (workflow?.definition) {
      try {
        const parsed = JSON.parse(workflow.definition) as {
          nodes?: Node<{ label: string; type: string; config?: string }>[];
          edges?: Edge[];
        };
        if (Array.isArray(parsed.nodes) && parsed.nodes.length) {
          initialNodes = parsed.nodes.map((n) => {
            const task = tasks.find((t) => t.name === n.data?.label || t.type === n.data?.type);
            return {
              id: n.id,
              type: "executionNode",
              position: n.position,
              data: {
                label: n.data.label,
                type: n.data.type,
                taskId: task?.id,
                status: "PENDING",
              },
            };
          });
        }
        if (Array.isArray(parsed.edges)) {
          initialEdges = parsed.edges;
        }
      } catch {
        // Fallback to sequential generation
      }
    }

    // If no nodes from definition, generate sequential layout from tasks
    if (!initialNodes.length) {
      initialNodes = [
        {
          id: "node-start",
          type: "executionNode",
          position: { x: 60, y: 140 },
          data: { label: "Trigger", type: "WEBHOOK", status: "SUCCESS", executionTimeMs: 0 },
        },
      ];

      tasks.forEach((task, index) => {
        initialNodes.push({
          id: `node-${task.id}`,
          type: "executionNode",
          position: { x: 340 + index * 280, y: 140 },
          data: {
            label: task.name,
            type: task.type,
            taskId: task.id,
            status: "PENDING",
          },
        });
      });

      for (let i = 0; i < initialNodes.length - 1; i++) {
        initialEdges.push({
          id: `edge-${initialNodes[i].id}-${initialNodes[i + 1].id}`,
          source: initialNodes[i].id,
          target: initialNodes[i + 1].id,
          animated: false,
          style: { stroke: "#94a3b8", strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8" },
        });
      }
    }

    // Apply replay step status
    const mappedNodes = initialNodes.map((node) => {
      if (node.id === "node-start" || node.id === "start") {
        return {
          ...node,
          data: {
            ...node.data,
            status: "SUCCESS" as const,
            executionTimeMs: 0,
          },
        };
      }

      const taskIndex = tasks.findIndex((t) => t.id === node.data.taskId || t.name === node.data.label);
      if (taskIndex === -1) {
        return node;
      }

      const stepData = executionSteps[taskIndex];
      const isExecuted = replayStep > 0 && taskIndex < replayStep;
      const isCurrentStep = replayStep > 0 && taskIndex === replayStep - 1;

      const status: ExecutionStatus = isExecuted || isCurrentStep
        ? (stepData?.status ?? "SUCCESS")
        : "PENDING";

      return {
        ...node,
        data: {
          ...node.data,
          status,
          executionTimeMs: isExecuted || isCurrentStep ? stepData?.executionTimeMs : null,
          startedAt: isExecuted || isCurrentStep ? stepData?.startedAt : null,
          inputData: stepData?.inputData,
          outputData: isExecuted || isCurrentStep ? stepData?.outputData : null,
          errorMessage: isExecuted || isCurrentStep ? stepData?.errorMessage : null,
          isActiveStep: isCurrentStep,
        },
      };
    });

    const mappedEdges = initialEdges.map((edge) => {
      const sourceNode = mappedNodes.find((n) => n.id === edge.source);
      const isSuccess = sourceNode?.data.status === "SUCCESS";
      const isRunning = sourceNode?.data.status === "RUNNING";

      return {
        ...edge,
        animated: isSuccess || isRunning,
        style: {
          stroke: isSuccess ? "#10b981" : isRunning ? "#0ea5e9" : "#cbd5e1",
          strokeWidth: isSuccess || isRunning ? 2.5 : 2,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isSuccess ? "#10b981" : isRunning ? "#0ea5e9" : "#cbd5e1",
        },
      };
    });

    return { graphNodes: mappedNodes, graphEdges: mappedEdges };
  }, [executionSteps, replayStep, tasks, workflow?.definition]);

  // Replay timer loop
  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const intervalMs = Math.max(200, 1000 / playbackSpeed);
    const timer = setInterval(() => {
      setReplayStep((current) => {
        if (current >= maxSteps) {
          setIsPlaying(false);
          return maxSteps;
        }
        return current + 1;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, maxSteps, playbackSpeed]);

  // Run execution handler
  const handleExecute = async (payloadToRun?: string) => {
    setLiveEvents([]);
    setLastResult(null);
    setIsPlaying(false);
    setReplayStep(0);

    try {
      const response = await executeWorkflow({
        id: workflowId,
        inputPayload: payloadToRun,
      }).unwrap();

      setLastResult(response.data);
      await refetchHistory();

      // Automatically start visual replay
      setReplayStep(1);
      setIsPlaying(true);

      if (response.data.status === "SUCCESS") {
        message.success("Workflow executed successfully!");
      } else if (response.data.status === "PAUSED") {
        message.warning(response.data.message);
      } else {
        message.error(response.data.message || "Workflow execution failed");
      }
    } catch {
      await refetchHistory();
      message.error("Workflow execution failed to start");
    }
  };

  const handleNodeClick = (_: unknown, node: Node<ExecutionNodeData>) => {
    setSelectedNodeData(node.data);
    setInspectorOpen(true);
  };

  const copyToClipboard = (text?: string | null) => {
    if (!text) return;
    void navigator.clipboard.writeText(text);
    message.success("Copied to clipboard");
  };

  if (loadingWorkflow) {
    return <PageSkeleton variant="detail" />;
  }

  const activeStepItem = replayStep > 0 && replayStep <= executionSteps.length ? executionSteps[replayStep - 1] : null;

  return (
    <div>
      {/* Top Header Row */}
      <div className="page-title-row">
        <div>
          <Space align="center">
            <Typography.Title level={2} style={{ margin: 0 }}>
              Execution Replay & Debugger
            </Typography.Title>
            <Tag color={workflow?.status === "ACTIVE" ? "green" : "blue"}>{workflow?.status}</Tag>
          </Space>
          <Typography.Paragraph type="secondary" style={{ marginTop: 4, marginBottom: 0 }}>
            {workflow?.name} · Step-by-step visual execution trace & node inspection
          </Typography.Paragraph>
        </div>
        <Space wrap>
          {executionRuns.length > 0 && (
            <Select
              style={{ width: 340 }}
              value={selectedRunId}
              onChange={(value) => {
                setSelectedRunId(value);
                setReplayStep(maxSteps);
                setIsPlaying(false);
              }}
              options={executionRuns.map((run) => ({ label: run.label, value: run.id }))}
            />
          )}
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.workflows)}>
            Workflows
          </Button>
          <Button icon={<BugOutlined />} onClick={() => setDebugModalOpen(true)}>
            Debug Custom Payload
          </Button>
          <Button
            icon={<SafetyCertificateOutlined />}
            onClick={() => setDebugModalOpen(true)}
          >
            Submit for Admin Review
          </Button>
          <Button icon={<ApiOutlined />} onClick={() => navigate(`/developer?workflowId=${workflowId}`)}>
            Webhook Simulator
          </Button>
          <Button type="primary" icon={<ThunderboltOutlined />} loading={executing} onClick={() => void handleExecute()}>
            Run Live
          </Button>
          <Button onClick={() => navigate(`/workflows/${workflowId}`)}>Designer</Button>
        </Space>
      </div>

      {/* Replay Controls Player Toolbar */}
      <div className="execution-replay-toolbar">
        <Space wrap size="middle">
          <Button.Group>
            <Tooltip title="Reset to start">
              <Button icon={<UndoOutlined />} onClick={() => { setIsPlaying(false); setReplayStep(0); }} />
            </Tooltip>
            <Tooltip title="Previous step">
              <Button
                icon={<StepBackwardOutlined />}
                disabled={replayStep <= 0}
                onClick={() => { setIsPlaying(false); setReplayStep((s) => Math.max(0, s - 1)); }}
              />
            </Tooltip>
            {isPlaying ? (
              <Button type="primary" icon={<PauseOutlined />} onClick={() => setIsPlaying(false)}>
                Pause
              </Button>
            ) : (
              <Button
                type="primary"
                icon={<CaretRightOutlined />}
                onClick={() => {
                  if (replayStep >= maxSteps) setReplayStep(0);
                  setIsPlaying(true);
                }}
              >
                {replayStep >= maxSteps ? "Replay Again" : "Play Replay"}
              </Button>
            )}
            <Tooltip title="Next step">
              <Button
                icon={<StepForwardOutlined />}
                disabled={replayStep >= maxSteps}
                onClick={() => { setIsPlaying(false); setReplayStep((s) => Math.min(maxSteps, s + 1)); }}
              />
            </Tooltip>
          </Button.Group>

          <Radio.Group
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(e.target.value)}
            size="small"
            optionType="button"
            buttonStyle="solid"
          >
            <Radio.Button value={1}>1x Speed</Radio.Button>
            <Radio.Button value={2}>2x</Radio.Button>
            <Radio.Button value={5}>5x</Radio.Button>
          </Radio.Group>
        </Space>

        <Space align="center">
          <Typography.Text strong>
            {replayStep === 0
              ? "Initial State (Ready)"
              : `Step ${replayStep} of ${maxSteps}: ${activeStepItem?.task.name ?? "Execution"}`}
          </Typography.Text>
          {activeStepItem?.status && (
            <Tag color={getStatusBadgeColor(activeStepItem.status)}>
              {activeStepItem.status} {activeStepItem.executionTimeMs ? `· ${activeStepItem.executionTimeMs}ms` : ""}
            </Tag>
          )}
        </Space>

        <div className="execution-scrubber-row">
          <Typography.Text type="secondary" style={{ fontSize: 12, minWidth: 50 }}>
            Step {replayStep}/{maxSteps}
          </Typography.Text>
          <Slider
            style={{ flex: 1, margin: "0 8px" }}
            min={0}
            max={maxSteps}
            value={replayStep}
            onChange={(value) => {
              setIsPlaying(false);
              setReplayStep(value);
            }}
            tooltip={{ formatter: (val) => (val === 0 ? "Ready" : `Step ${val}: ${executionSteps[val! - 1]?.task.name}`) }}
          />
          <Button
            size="small"
            icon={<ReloadOutlined />}
            loading={fetchingHistory}
            onClick={() => void refetchHistory()}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Visual Execution Canvas */}
      <Card style={{ marginBottom: 16, padding: 0 }} bodyStyle={{ padding: 0 }}>
        <div className="execution-canvas-wrapper">
          <ReactFlow
            nodes={graphNodes}
            edges={graphEdges}
            nodeTypes={nodeTypes}
            onNodeClick={handleNodeClick}
            fitView
            attributionPosition="bottom-left"
          >
            <Background gap={18} size={1.2} color="#cbd5e1" />
            <Controls />
            <MiniMap style={{ borderRadius: 8 }} />
          </ReactFlow>
        </div>
      </Card>

      {/* Execution Diagnostics & Activity Tabs */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card
            className="ops-card"
            title="Step-by-Step Execution Sequence"
            extra={<Tag color="blue">{executionSteps.length} Nodes</Tag>}
          >
            <List
              dataSource={executionSteps}
              renderItem={(item, index) => {
                const isCurrent = replayStep === index + 1;
                const isPassed = replayStep > index + 1;

                return (
                  <List.Item
                    style={{
                      cursor: "pointer",
                      borderRadius: 10,
                      padding: "10px 14px",
                      marginBottom: 6,
                      background: isCurrent ? "rgba(99, 102, 241, 0.08)" : isPassed ? "#f8fafc" : "transparent",
                      border: isCurrent ? "1px solid #6366f1" : "1px solid transparent",
                    }}
                    onClick={() => {
                      setReplayStep(index + 1);
                      setIsPlaying(false);
                      setSelectedNodeData({
                        label: item.task.name,
                        type: item.task.type,
                        taskId: item.task.id,
                        status: item.status,
                        executionTimeMs: item.executionTimeMs,
                        startedAt: item.startedAt,
                        inputData: item.inputData,
                        outputData: item.outputData,
                        errorMessage: item.errorMessage,
                      });
                      setInspectorOpen(true);
                    }}
                  >
                    <List.Item.Meta
                      avatar={
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            display: "grid",
                            placeItems: "center",
                            background: isCurrent ? "#e0e7ff" : "#f1f5f9",
                            color: isCurrent ? "#4f46e5" : "#475569",
                          }}
                        >
                          {getNodeIcon(item.task.type)}
                        </div>
                      }
                      title={
                        <Space>
                          <Typography.Text strong>{item.task.name}</Typography.Text>
                          <Tag>{item.task.type}</Tag>
                        </Space>
                      }
                      description={
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          {item.startedAt ? formatDateTime(item.startedAt) : "Awaiting execution"}
                        </Typography.Text>
                      }
                    />
                    <Space>
                      {item.executionTimeMs !== undefined && item.executionTimeMs !== null && (
                        <Typography.Text code>{item.executionTimeMs}ms</Typography.Text>
                      )}
                      <Tag color={getStatusBadgeColor(item.status)}>{item.status}</Tag>
                    </Space>
                  </List.Item>
                );
              }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card className="ops-card" title="Live WebSocket Event Stream" extra={<Tag color="green">Live</Tag>}>
            <List
              dataSource={liveEvents}
              locale={{ emptyText: "No real-time events yet. Trigger a run to watch events stream." }}
              renderItem={(event) => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <Space>
                        <Tag color={getStatusBadgeColor(event.status)}>{event.status}</Tag>
                        <Typography.Text strong>{event.taskName ?? "Workflow"}</Typography.Text>
                      </Space>
                    }
                    description={`${event.message} · ${formatDateTime(event.timestamp)}`}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      {/* Node Inspector Drawer */}
      <Drawer
        title={
          <Space>
            {selectedNodeData && getNodeIcon(selectedNodeData.type)}
            <span>{selectedNodeData?.label ?? "Node Inspector"}</span>
            {selectedNodeData?.status && (
              <Tag color={getStatusBadgeColor(selectedNodeData.status)}>{selectedNodeData.status}</Tag>
            )}
          </Space>
        }
        placement="right"
        width={560}
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
      >
        {selectedNodeData && (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            {selectedNodeData.errorMessage && (
              <Alert
                type="error"
                showIcon
                message="Execution Failure"
                description={selectedNodeData.errorMessage}
              />
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10 }}>
                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                  NODE TYPE
                </Typography.Text>
                <div>
                  <Typography.Text strong>{selectedNodeData.type}</Typography.Text>
                </div>
              </div>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10 }}>
                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                  EXECUTION TIME
                </Typography.Text>
                <div>
                  <Typography.Text strong>
                    {selectedNodeData.executionTimeMs !== undefined && selectedNodeData.executionTimeMs !== null
                      ? `${selectedNodeData.executionTimeMs} ms`
                      : "Pending"}
                  </Typography.Text>
                </div>
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <Typography.Text strong>Input Data / Configuration</Typography.Text>
                <Button
                  size="small"
                  icon={<CopyOutlined />}
                  onClick={() => copyToClipboard(selectedNodeData.inputData)}
                >
                  Copy
                </Button>
              </div>
              <pre className="json-code-box">
                {(() => {
                  try {
                    return JSON.stringify(JSON.parse(selectedNodeData.inputData ?? "{}"), null, 2);
                  } catch {
                    return selectedNodeData.inputData ?? "(empty)";
                  }
                })()}
              </pre>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <Typography.Text strong>Output Result / Response</Typography.Text>
                <Button
                  size="small"
                  icon={<CopyOutlined />}
                  onClick={() => copyToClipboard(selectedNodeData.outputData)}
                >
                  Copy
                </Button>
              </div>
              <pre className="json-code-box">
                {(() => {
                  try {
                    return JSON.stringify(JSON.parse(selectedNodeData.outputData ?? "{}"), null, 2);
                  } catch {
                    return selectedNodeData.outputData ?? "(No output generated yet)";
                  }
                })()}
              </pre>
            </div>
          </Space>
        )}
      </Drawer>

      {/* Debugger with Custom Payload Modal */}
      <Modal
        title={
          <Space>
            <BugOutlined style={{ color: "#6366f1" }} />
            <span>Dry Run & Debug with Custom Payload</span>
          </Space>
        }
        open={debugModalOpen}
        onCancel={() => setDebugModalOpen(false)}
        width={640}
        footer={[
          <Button key="cancel" onClick={() => setDebugModalOpen(false)}>
            Cancel
          </Button>,
          <Button
            key="submitApproval"
            icon={<SafetyCertificateOutlined />}
            loading={submittingApproval}
            onClick={async () => {
              try {
                await requestExecution({
                  workflowId,
                  inputPayload: customPayload,
                }).unwrap();
                message.success("Workflow execution request submitted to Admin for verification!");
                setDebugModalOpen(false);
              } catch {
                message.error("Failed to submit request to Admin");
              }
            }}
          >
            Submit for Admin Review
          </Button>,
          <Button
            key="run"
            type="primary"
            icon={<PlayCircleOutlined />}
            loading={executing}
            onClick={() => {
              setDebugModalOpen(false);
              void handleExecute(customPayload);
            }}
          >
            Execute & Trace
          </Button>,
        ]}
      >
        <Space direction="vertical" style={{ width: "100%" }} size="middle">
          <Typography.Paragraph type="secondary">
            Provide a custom test payload to inject into the workflow start trigger. All downstream tasks will resolve
            dynamic tokens like <code>{"{{input}}"}</code> using this payload.
          </Typography.Paragraph>

          <Space wrap>
            <Button
              size="small"
              onClick={() =>
                setCustomPayload(
                  JSON.stringify(
                    { orderId: 5092, amount: 199.99, status: "paid", user: "john@example.com" },
                    null,
                    2
                  )
                )
              }
            >
              Preset: E-Commerce Order
            </Button>
            <Button
              size="small"
              onClick={() =>
                setCustomPayload(
                  JSON.stringify(
                    { event: "signup", email: "user@demo.com", role: "admin", company: "TechCorp" },
                    null,
                    2
                  )
                )
              }
            >
              Preset: User Signup
            </Button>
            <Button
              size="small"
              onClick={() =>
                setCustomPayload(
                  JSON.stringify(
                    { severity: "CRITICAL", service: "payment-gateway", message: "Timeout on checkout" },
                    null,
                    2
                  )
                )
              }
            >
              Preset: DevOps Alert
            </Button>
          </Space>

          <Input.TextArea
            rows={10}
            value={customPayload}
            onChange={(e) => setCustomPayload(e.target.value)}
            style={{
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              fontSize: 13,
            }}
          />
        </Space>
      </Modal>
    </div>
  );
}
