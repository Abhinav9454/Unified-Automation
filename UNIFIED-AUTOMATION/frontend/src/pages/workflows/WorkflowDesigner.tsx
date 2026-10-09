import { App, Button, Card, Col, Collapse, Divider, Input, InputNumber, Modal, Row, Select, Space, Table, Tag, Typography, Upload } from "antd";

import {
  ApiOutlined,
  BranchesOutlined,
  ClockCircleOutlined,
  CodeOutlined,
  DatabaseOutlined,
  DownloadOutlined,
  FieldTimeOutlined,
  ForkOutlined,
  GithubOutlined,
  MailOutlined,
  MessageOutlined,
  NodeIndexOutlined,
  PlayCircleOutlined,
  RobotOutlined,
  SendOutlined,
  SlackOutlined,
  TableOutlined,
  FileTextOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  UploadOutlined,
  SearchOutlined,
  AlignCenterOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";
import { Formik } from "formik";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "reactflow";
import "reactflow/dist/style.css";
import {
  useCreateWorkflowMutation,
  useGenerateWorkflowAiMutation,
  useGetWorkflowQuery,
  useGetWorkflowVersionsQuery,
  useGetWorkflowWebhookQuery,
  useRestoreWorkflowVersionMutation,
  useUpdateWorkflowMutation,
} from "../../services/workflowService";
import { useGetToolCatalogQuery } from "../../services/toolCatalogService";
import type { WorkflowAiGenerateResponse, WorkflowFormValues, WorkflowNodeData, WorkflowStatus, WorkflowTestNodeResult } from "../../types/workflow";

import { ROUTES, TOOL_CATALOG } from "../../utils/constants";
import { workflowSchema } from "../../utils/validators";
import { FieldMappingEditor } from "../../components/workflow/FieldMappingEditor";

const initialNodes: Node<WorkflowNodeData>[] = [
  { id: "start", position: { x: 120, y: 120 }, data: { label: "Start", type: "WEBHOOK" }, type: "automation" },
];

const nodeMeta = {
  HTTP: { label: "HTTP", accent: "#0f766e", icon: <ApiOutlined /> },
  WEBHOOK: { label: "Webhook", accent: "#2563eb", icon: <ThunderboltOutlined /> },
  CRON_TRIGGER: { label: "Cron", accent: "#7c3aed", icon: <ClockCircleOutlined /> },
  CONDITION: { label: "Branch", accent: "#d97706", icon: <BranchesOutlined /> },
  LOOP: { label: "Loop", accent: "#0891b2", icon: <ForkOutlined /> },
  DELAY: { label: "Delay", accent: "#64748b", icon: <FieldTimeOutlined /> },
  SCRIPT: { label: "Script", accent: "#334155", icon: <CodeOutlined /> },
  EMAIL: { label: "Email", accent: "#db2777", icon: <MailOutlined /> },
  DATABASE: { label: "Database", accent: "#475569", icon: <DatabaseOutlined /> },
  TRANSFORM: { label: "Transform", accent: "#16a34a", icon: <NodeIndexOutlined /> },
  APPROVAL: { label: "Approval", accent: "#ca8a04", icon: <SafetyCertificateOutlined /> },
  NOTIFICATION: { label: "Notify", accent: "#dc2626", icon: <ThunderboltOutlined /> },
  SUB_WORKFLOW: { label: "Sub-flow", accent: "#4338ca", icon: <NodeIndexOutlined /> },
  CUSTOM_TOOL: { label: "Custom", accent: "#0f766e", icon: <ThunderboltOutlined /> },
  AI_PROMPT: { label: "AI Prompt", accent: "#8b5cf6", icon: <RobotOutlined /> },
  AI_SUMMARIZE: { label: "AI Summarize", accent: "#a855f7", icon: <FileTextOutlined /> },
  AI_EXTRACT: { label: "AI Extract", accent: "#ec4899", icon: <CodeOutlined /> },
  SLACK: { label: "Slack", accent: "#4a154b", icon: <SlackOutlined /> },
  DISCORD: { label: "Discord", accent: "#5865f2", icon: <MessageOutlined /> },
  TELEGRAM: { label: "Telegram", accent: "#229ed9", icon: <SendOutlined /> },
  GITHUB: { label: "GitHub", accent: "#24292f", icon: <GithubOutlined /> },
  GOOGLE_SHEETS: { label: "Sheets", accent: "#0f9d58", icon: <TableOutlined /> },
} as const;

const getNodeMeta = (type: string) => nodeMeta[type as keyof typeof nodeMeta] ?? {
  label: type.replace(/_/g, " "),
  accent: "#0f766e",
  icon: <ThunderboltOutlined />,
};

function AutomationNode({ data, selected, id }: NodeProps<WorkflowNodeData>) {
  const meta = getNodeMeta(data.type);
  const isStart = id === "start";

  return (
    <div
      className={`automation-node ${selected ? "automation-node-selected" : ""}`}
      style={{ "--node-accent": meta.accent } as CSSProperties}
    >
      {!isStart && <Handle type="target" position={Position.Left} className="automation-node-handle" />}
      <div className="automation-node-topline" />
      <div className="automation-node-body">
        <div className="automation-node-icon">{meta.icon}</div>
        <div className="automation-node-copy">
          <span>{meta.label}</span>
          <strong>{data.label}</strong>
        </div>
      </div>
      {data.retryCount ? <div className="automation-node-pill">{data.retryCount} retries</div> : null}
      <Handle type="source" position={Position.Right} className="automation-node-handle" />
      {data.type === "CONDITION" ? (
        <>
          <Handle id="true" type="source" position={Position.Bottom} className="automation-node-handle automation-node-handle-true" />
          <Handle id="false" type="source" position={Position.Top} className="automation-node-handle automation-node-handle-false" />
        </>
      ) : null}
    </div>
  );
}

const getErrorMessage = (error: unknown) => {
  const maybeError = error as { data?: { message?: string } };
  return maybeError.data?.message ?? "Workflow could not be saved. Please check your model and try again.";
};

const parseJson = (value: string, fallback: unknown = {}) => {
  if (!value.trim()) {
    return fallback;
  }
  return JSON.parse(value);
};

const getPathValue = (source: unknown, path: string) => path
  .split(".")
  .filter(Boolean)
  .reduce<unknown>((current, key) => {
    if (current && typeof current === "object" && key in current) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, source);

const simulateNode = (node: Node<WorkflowNodeData>, input: unknown): WorkflowTestNodeResult => {
  try {
    const config = parseJson(node.data.config ?? "{}", {});
    const configObject = config && typeof config === "object" ? config as Record<string, unknown> : {};
    const base = { input, config: configObject };

    if (configObject.fail === true) {
      throw new Error("Config requested a simulated failure");
    }

    switch (node.data.type) {
      case "CRON_TRIGGER":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: { ...base, next: "Quartz will schedule this when workflow status is ACTIVE" },
        };
      case "CONDITION": {
        const path = String(configObject.path ?? "status");
        const equals = configObject.equals ?? "success";
        const actual = getPathValue(input, path);
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: { ...base, branch: actual === equals ? "true" : "false", actual, equals },
        };
      }
      case "LOOP": {
        const path = String(configObject.itemsPath ?? "items");
        const items = getPathValue(input, path);
        if (!Array.isArray(items)) {
          throw new Error(`Expected array at "${path}"`);
        }
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: { ...base, itemCount: items.length, items },
        };
      }
      case "SCRIPT":
      case "TRANSFORM":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: { ...base, transformed: true },
        };
      case "SUB_WORKFLOW":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: { ...base, childWorkflowId: configObject.workflowId ?? null },
        };
      case "AI_PROMPT":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            model: configObject.model ?? "gemini-1.5-flash",
            response: "AI Analysis: The input workflow data was parsed and evaluated successfully.",
          },
        };
      case "AI_SUMMARIZE":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            summary: ["Key workflow trigger event parsed", "Processed input payload and highlighted key metrics"],
          },
        };
      case "AI_EXTRACT":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            extracted: {
              status: "parsed",
              entities: configObject.fieldsToExtract ?? "name, email, priority",
            },
          },
        };
      case "SLACK":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            channel: configObject.channel ?? "#general",
            delivered: true,
            simulated: true,
          },
        };
      case "DISCORD":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            username: configObject.username ?? "Unified Bot",
            delivered: true,
            simulated: true,
          },
        };
      case "TELEGRAM":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            chatId: configObject.chatId ?? "@channel",
            delivered: true,
            simulated: true,
          },
        };
      case "GITHUB":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            repo: `${configObject.owner ?? "owner"}/${configObject.repo ?? "repo"}`,
            created: true,
            simulated: true,
          },
        };
      case "GOOGLE_SHEETS":
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: {
            ...base,
            spreadsheetId: configObject.spreadsheetId ?? "mock_sheet_id",
            appendedRow: configObject.rowValues ?? "sample,data",
            simulated: true,
          },
        };
      default:
        return {
          nodeId: node.id,
          label: node.data.label,
          type: node.data.type,
          status: "SUCCESS",
          output: { ...base, message: `${node.data.type} simulated successfully` },
        };
    }
  } catch (error) {
    return {
      nodeId: node.id,
      label: node.data.label,
      type: node.data.type,
      status: "FAILED",
      error: error instanceof Error ? error.message : "Node simulation failed",
    };
  }
};

const configTemplateFor = (taskType: WorkflowNodeData["type"]) => {
  switch (taskType) {
    case "CRON_TRIGGER":
      return '{\n  "cronExpression": "0 0 9 * * ?"\n}';
    case "WEBHOOK":
      return '{\n  "method": "POST"\n}';
    case "CONDITION":
      return '{\n  "path": "status",\n  "equals": "success"\n}';
    case "LOOP":
      return '{\n  "itemsPath": "items"\n}';
    case "SUB_WORKFLOW":
      return '{\n  "workflowId": 1\n}';
    case "HTTP":
      return '{\n  "url": "https://api.example.com",\n  "method": "POST"\n}';
    case "AI_PROMPT":
      return '{\n  "model": "gemini-1.5-flash",\n  "prompt": "Evaluate this incoming message and draft an automated reply:\\n{{input}}",\n  "systemInstruction": "You are a helpful AI automation assistant in Unified Automation.",\n  "temperature": 0.7\n}';
    case "AI_SUMMARIZE":
      return '{\n  "model": "gemini-1.5-flash",\n  "textToSummarize": "{{input}}",\n  "maxSentences": 3\n}';
    case "AI_EXTRACT":
      return '{\n  "model": "gemini-1.5-flash",\n  "text": "{{input}}",\n  "fieldsToExtract": "name, email, priority, intent"\n}';
    case "SLACK":
      return '{\n  "webhookUrl": "https://hooks.slack.com/services/...",\n  "channel": "#general",\n  "message": "Workflow notification: {{input}}"\n}';
    case "DISCORD":
      return '{\n  "webhookUrl": "https://discord.com/api/webhooks/...",\n  "username": "Unified Bot",\n  "content": "Alert: {{input}}"\n}';
    case "TELEGRAM":
      return '{\n  "botToken": "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11",\n  "chatId": "-100123456789",\n  "text": "Telegram alert: {{input}}"\n}';
    case "GITHUB":
      return '{\n  "token": "ghp_xxxxxxxxxxxx",\n  "owner": "my-org",\n  "repo": "my-repo",\n  "title": "Automated workflow issue",\n  "body": "Reported details:\\n{{input}}"\n}';
    case "GOOGLE_SHEETS":
      return '{\n  "spreadsheetId": "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",\n  "webhookUrl": "https://script.google.com/macros/s/.../exec",\n  "rowValues": "Timestamp, Status, {{input}}"\n}';
    default:
      return "{}";
  }
};

const mergeRetryConfig = (rawConfig: string | undefined, retryBackoffSeconds?: number) => {
  const config = parseJson(rawConfig ?? "{}", {});
  const configObject = config && typeof config === "object" ? config as Record<string, unknown> : {};
  if (retryBackoffSeconds && retryBackoffSeconds > 0) {
    configObject.retryBackoffSeconds = retryBackoffSeconds;
  } else {
    delete configObject.retryBackoffSeconds;
  }
  return JSON.stringify(configObject, null, 2);
};

const getConfigObject = (rawConfig?: string) => {
  try {
    const parsed = parseJson(rawConfig ?? "{}", {});
    return parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : {};
  } catch {
    return {};
  }
};

export default function WorkflowDesigner() {
  const { id } = useParams();
  const workflowId = id ? Number(id) : undefined;
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { data } = useGetWorkflowQuery(workflowId!, { skip: !workflowId });
  const { data: versions } = useGetWorkflowVersionsQuery(workflowId!, { skip: !workflowId });
  const { data: customTools } = useGetToolCatalogQuery();
  const [createWorkflow, { isLoading: creating }] = useCreateWorkflowMutation();
  const [updateWorkflow, { isLoading: updating }] = useUpdateWorkflowMutation();
  const [restoreVersion, { isLoading: restoring }] = useRestoreWorkflowVersionMutation();
  const [generateWorkflowAi, { isLoading: isGeneratingAi }] = useGenerateWorkflowAiMutation();
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([]);
  const { data: webhook } = useGetWorkflowWebhookQuery(workflowId!, {
    skip: !workflowId || !nodes.some((node) => node.data.type === "WEBHOOK"),
  });
  const [selectedNodeId, setSelectedNodeId] = useState<string>("start");
  const [testInput, setTestInput] = useState('{"status":"success","items":[{"id":1},{"id":2}]}');
  const [testResults, setTestResults] = useState<WorkflowTestNodeResult[]>([]);
  const [debugOpen, setDebugOpen] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState("Manual save");
  const latestValuesRef = useRef<WorkflowFormValues | null>(null);
  const setFieldValueRef = useRef<((field: string, value: unknown) => void) | null>(null);
  const lastSavedSnapshotRef = useRef<string>("");
  const autosavingRef = useRef(false);
  const nodeTypes = useMemo(() => ({ automation: AutomationNode }), []);
  const catalogGroups = useMemo(() => {
    const dynamicGroups = (customTools?.data ?? []).reduce<Record<string, { type: string; title: string; description?: string | null }[]>>((groups, tool) => {
      groups[tool.category] = [...(groups[tool.category] ?? []), { type: tool.type, title: tool.name, description: tool.description }];
      return groups;
    }, {});
    return [
      ...TOOL_CATALOG,
      ...Object.entries(dynamicGroups).map(([category, tools]) => ({ category, tools })),
    ];
  }, [customTools]);

  const [toolSearch, setToolSearch] = useState("");
  const filteredCatalogGroups = useMemo(() => {
    if (!toolSearch.trim()) {
      return catalogGroups;
    }
    const q = toolSearch.toLowerCase();
    return catalogGroups
      .map((group) => ({
        ...group,
        tools: group.tools.filter(
          (t) => t.title.toLowerCase().includes(q) || t.type.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.tools.length > 0);
  }, [catalogGroups, toolSearch]);

  const autoLayoutDAG = () => {
    setNodes((currentNodes) =>
      currentNodes.map((node, index) => ({
        ...node,
        position: {
          x: 100 + (index % 3) * 270,
          y: 120 + Math.floor(index / 3) * 160,
        },
      }))
    );
    message.success("DAG aligned automatically into clean grid");
  };

  const initialValues: WorkflowFormValues = useMemo(() => ({
    name: data?.data.name ?? "",
    description: data?.data.description ?? "",
    definition: data?.data.definition ?? "",
    status: data?.data.status ?? "DRAFT",
  }), [data]);

  useEffect(() => {
    if (!data?.data.definition) {
      return;
    }

    try {
      const parsed = JSON.parse(data.data.definition) as {
        nodes?: Node<WorkflowNodeData>[];
        edges?: Edge[];
      };
      if (Array.isArray(parsed.nodes) && parsed.nodes.length) {
        setNodes(parsed.nodes.map((node) => ({ ...node, type: "automation" })));
      }
      if (Array.isArray(parsed.edges)) {
        setEdges(parsed.edges);
      }
    } catch {
      message.warning("Saved workflow definition is not valid designer JSON");
    }
  }, [data, message, setEdges, setNodes]);

  useEffect(() => {
    if (!workflowId || !data?.data) {
      return;
    }
    lastSavedSnapshotRef.current = JSON.stringify({
      name: data.data.name ?? "",
      description: data.data.description ?? "",
      status: data.data.status ?? "DRAFT",
      definition: data.data.definition ?? "",
    });
    setAutosaveStatus("Saved");
  }, [data, workflowId]);

  useEffect(() => {
    if (!workflowId) {
      return;
    }

    const interval = window.setInterval(async () => {
      if (autosavingRef.current || !latestValuesRef.current) {
        return;
      }

      const definition = JSON.stringify({ nodes, edges }, null, 2);
      const payload = { ...latestValuesRef.current, definition };
      const snapshot = JSON.stringify(payload);

      if (snapshot === lastSavedSnapshotRef.current) {
        return;
      }

      autosavingRef.current = true;
      setAutosaveStatus("Saving...");
      try {
        await updateWorkflow({ id: workflowId, payload }).unwrap();
        lastSavedSnapshotRef.current = snapshot;
        setAutosaveStatus("Saved");
      } catch {
        setAutosaveStatus("Autosave failed");
      } finally {
        autosavingRef.current = false;
      }
    }, 30000);

    return () => window.clearInterval(interval);
  }, [workflowId, nodes, edges, updateWorkflow]);

  const onConnect = useCallback((connection: Connection) => setEdges((items) => addEdge(connection, items)), [setEdges]);

  const addTaskNode = (taskType: WorkflowNodeData["type"]) => {
    const idValue = `${taskType}-${Date.now()}`;
    setNodes((items) => [
      ...items,
      {
        id: idValue,
        position: { x: 140 + items.length * 60, y: 160 + items.length * 40 },
        data: { label: `${taskType} Tool`, type: taskType, config: configTemplateFor(taskType) },
        type: "automation",
      },
    ]);
    setSelectedNodeId(idValue);
  };

  const runTest = () => {
    try {
      const input = parseJson(testInput, {});
      const results = nodes
        .filter((node) => node.id !== "start")
        .map((node) => simulateNode(node, input));
      setTestResults(results);
      setDebugOpen(true);
      message.success("Debug run completed");
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Test input is not valid JSON");
    }
  };

  const exportWorkflow = (values: WorkflowFormValues) => {
    const blob = new Blob([JSON.stringify({ ...values, definition: { nodes, edges } }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${values.name || "workflow"}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importWorkflow = async (file: File, setFieldValue: (field: string, value: unknown) => void) => {
    try {
      const parsed = JSON.parse(await file.text()) as WorkflowFormValues & {
        definition?: string | { nodes?: Node<WorkflowNodeData>[]; edges?: Edge[] };
      };
      if (parsed.name) {
        setFieldValue("name", parsed.name);
      }
      if (parsed.description) {
        setFieldValue("description", parsed.description);
      }
      if (parsed.status) {
        setFieldValue("status", parsed.status);
      }
      const definition = typeof parsed.definition === "string" ? JSON.parse(parsed.definition) : parsed.definition;
      if (Array.isArray(definition?.nodes)) {
        setNodes(definition.nodes);
      }
      if (Array.isArray(definition?.edges)) {
        setEdges(definition.edges);
      }
      message.success("Workflow imported");
    } catch {
      message.error("Import file is not a valid workflow JSON");
    }
  };

  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiResult, setAiResult] = useState<WorkflowAiGenerateResponse | null>(null);

  const handleGenerateAi = async () => {
    if (!aiPrompt.trim()) {
      message.warning("Please describe what workflow you would like to generate.");
      return;
    }
    try {
      const response = await generateWorkflowAi({ prompt: aiPrompt.trim() }).unwrap();
      if (response.data) {
        setAiResult(response.data);
        message.success("AI Workflow designed successfully!");
      }
    } catch {
      message.error("Failed to generate workflow. Please try again.");
    }
  };

  const handleApplyAiWorkflow = () => {
    if (!aiResult) return;
    try {
      const parsed = JSON.parse(aiResult.definition) as { nodes: Node<WorkflowNodeData>[]; edges: Edge[] };
      if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
        setNodes(parsed.nodes.map((node) => ({ ...node, type: "automation" })));
        setEdges(parsed.edges ?? []);
        setSelectedNodeId(parsed.nodes[0].id);
        if (setFieldValueRef.current) {
          setFieldValueRef.current("name", aiResult.name);
          if (aiResult.description) {
            setFieldValueRef.current("description", aiResult.description);
          }
        }
        message.success(`Applied ${parsed.nodes.length} nodes to canvas!`);
        setIsAiModalOpen(false);
        setAiResult(null);
      }
    } catch {
      message.error("Failed to parse generated workflow definition.");
    }
  };


  const selectedNode = nodes.find((node) => node.id === selectedNodeId);
  const updateSelectedNode = (updates: Partial<WorkflowNodeData>) => {
    setNodes((items) => items.map((node) => (
      node.id === selectedNodeId ? { ...node, data: { ...node.data, ...updates } } : node
    )));
  };
  const selectedConfig = getConfigObject(selectedNode?.data.config);
  const updateSelectedConfigField = (field: string, value: unknown) => {
    updateSelectedNode({
      config: JSON.stringify({ ...selectedConfig, [field]: value }, null, 2),
    });
  };

  const renderConfigForm = () => {
    if (!selectedNode) {
      return null;
    }

    const textField = (field: string, label: string, placeholder?: string) => (
      <div>
        <Typography.Text type="secondary">{label}</Typography.Text>
        <Input
          value={String(selectedConfig[field] ?? "")}
          placeholder={placeholder}
          onChange={(event) => updateSelectedConfigField(field, event.target.value)}
        />
      </div>
    );

    const numberField = (field: string, label: string) => (
      <div>
        <Typography.Text type="secondary">{label}</Typography.Text>
        <InputNumber
          min={0}
          value={Number(selectedConfig[field] ?? 0)}
          onChange={(value) => updateSelectedConfigField(field, value ?? 0)}
          style={{ width: "100%" }}
        />
      </div>
    );

    switch (selectedNode.data.type) {
      case "HTTP":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("url", "URL", "https://api.example.com")}
            <div>
              <Typography.Text type="secondary">Method</Typography.Text>
              <Select
                value={String(selectedConfig.method ?? "GET")}
                onChange={(value) => updateSelectedConfigField("method", value)}
                options={["GET", "POST", "PUT", "PATCH", "DELETE"].map((value) => ({ label: value, value }))}
                style={{ width: "100%" }}
              />
            </div>
            {textField("headers", "Headers JSON", '{"Authorization":"Bearer {{secrets.API_TOKEN}}"}')}
            {textField("body", "Body JSON", '{"email":"user@example.com"}')}
          </Space>
        );
      case "EMAIL":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("to", "To", "customer@example.com")}
            {textField("subject", "Subject", "Your workflow completed")}
            {textField("body", "Body", "Hello {{input.name}}")}
          </Space>
        );
      case "CONDITION":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("path", "Input path", "status")}
            {textField("equals", "Equals", "success")}
          </Space>
        );
      case "LOOP":
        return <Space direction="vertical" style={{ width: "100%" }}>{textField("itemsPath", "Items path", "items")}</Space>;
      case "DELAY":
        return <Space direction="vertical" style={{ width: "100%" }}>{numberField("durationSeconds", "Duration seconds")}</Space>;
      case "APPROVAL":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("approverEmail", "Approver email", "manager@example.com")}
            {textField("message", "Approval message", "Please review this workflow run")}
          </Space>
        );
      case "CRON_TRIGGER": {
        const cronPresets = [
          { label: "Every 5 min", value: "0 */5 * * * ?", desc: "Triggers every 5 minutes" },
          { label: "Every 15 min", value: "0 */15 * * * ?", desc: "Triggers every 15 minutes" },
          { label: "Hourly", value: "0 0 * * * ?", desc: "At the start of every hour" },
          { label: "Daily (09:00 AM)", value: "0 0 9 * * ?", desc: "Every day at 09:00 AM UTC" },
          { label: "Weekdays (09:00 AM)", value: "0 0 9 ? * MON-FRI", desc: "Monday to Friday at 09:00 AM UTC" },
          { label: "Weekly (Monday)", value: "0 0 0 ? * MON", desc: "Every Monday at midnight UTC" },
        ];
        const currentCron = String(selectedConfig.cronExpression ?? "0 0 9 * * ?");
        const matchedPreset = cronPresets.find((p) => p.value === currentCron);

        return (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            <div>
              <Typography.Text type="secondary" style={{ display: "block", marginBottom: 6 }}>
                Quick Schedule Presets
              </Typography.Text>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                {cronPresets.map((preset) => (
                  <Tag.CheckableTag
                    key={preset.value}
                    checked={currentCron === preset.value}
                    onChange={() => updateSelectedConfigField("cronExpression", preset.value)}
                    style={{ borderRadius: 6, padding: "3px 8px", cursor: "pointer" }}
                  >
                    {preset.label}
                  </Tag.CheckableTag>
                ))}
              </div>
            </div>
            {textField("cronExpression", "Quartz Cron Expression", "0 0 9 * * ?")}
            <div style={{ padding: 10, borderRadius: 8, background: "rgba(124, 58, 237, 0.08)", border: "1px solid rgba(124, 58, 237, 0.2)" }}>
              <Typography.Text strong style={{ display: "block", color: "#7c3aed", fontSize: 13 }}>
                Schedule Preview:
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {matchedPreset ? matchedPreset.desc : `Custom Quartz schedule: ${currentCron}`}
              </Typography.Text>
            </div>
          </Space>
        );
      }
      case "SUB_WORKFLOW":
        return <Space direction="vertical" style={{ width: "100%" }}>{numberField("workflowId", "Child workflow ID")}</Space>;
      case "WEBHOOK":
        return (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            <div>
              <Typography.Text type="secondary">Inbound HTTP Method</Typography.Text>
              <Select
                value={String(selectedConfig.method ?? "POST")}
                onChange={(value) => updateSelectedConfigField("method", value)}
                options={["POST", "PUT", "PATCH", "GET"].map((value) => ({ label: value, value }))}
                style={{ width: "100%" }}
              />
            </div>
            <FieldMappingEditor
              rules={Array.isArray(selectedConfig.fieldMappings) ? selectedConfig.fieldMappings : []}
              onChange={(newRules) => updateSelectedConfigField("fieldMappings", newRules)}
              title="Webhook Field Transformer"
              subtitle="Map incoming JSON fields to normalized variables for downstream nodes"
            />
          </Space>
        );
      case "TRANSFORM":
        return (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            {textField("path", "Scope Path (Optional)", "e.g. data or items[0]")}
            <FieldMappingEditor
              rules={Array.isArray(selectedConfig.fieldMappings) ? selectedConfig.fieldMappings : []}
              onChange={(newRules) => updateSelectedConfigField("fieldMappings", newRules)}
              title="Transform & Field Mappings"
              subtitle="Restructure input data into new target field names and types"
            />
          </Space>
        );
      case "AI_PROMPT":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            <div>
              <Typography.Text type="secondary">AI Model</Typography.Text>
              <Select
                value={String(selectedConfig.model ?? "gemini-1.5-flash")}
                onChange={(value) => updateSelectedConfigField("model", value)}
                options={[
                  { label: "Google Gemini 1.5 Flash (Fast)", value: "gemini-1.5-flash" },
                  { label: "Google Gemini 1.5 Pro (Deep)", value: "gemini-1.5-pro" },
                  { label: "OpenAI GPT-4o-mini", value: "gpt-4o-mini" },
                  { label: "OpenAI GPT-4o", value: "gpt-4o" },
                ]}
                style={{ width: "100%" }}
              />
            </div>
            {textField("prompt", "Prompt Template (use {{input}} for dynamic data)", "Analyze this incoming payload:\n{{input}}")}
            {textField("systemInstruction", "System Instruction", "You are an autonomous AI analyst in Unified Automation.")}
            {numberField("temperature", "Temperature (0.0 = deterministic, 1.0 = creative)")}
          </Space>
        );
      case "AI_SUMMARIZE":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            <div>
              <Typography.Text type="secondary">AI Model</Typography.Text>
              <Select
                value={String(selectedConfig.model ?? "gemini-1.5-flash")}
                onChange={(value) => updateSelectedConfigField("model", value)}
                options={[
                  { label: "Google Gemini 1.5 Flash", value: "gemini-1.5-flash" },
                  { label: "Google Gemini 1.5 Pro", value: "gemini-1.5-pro" },
                ]}
                style={{ width: "100%" }}
              />
            </div>
            {textField("textToSummarize", "Text to Summarize", "{{input}}")}
            {numberField("maxSentences", "Max Bullet Points / Sentences")}
          </Space>
        );
      case "AI_EXTRACT":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            <div>
              <Typography.Text type="secondary">AI Model</Typography.Text>
              <Select
                value={String(selectedConfig.model ?? "gemini-1.5-flash")}
                onChange={(value) => updateSelectedConfigField("model", value)}
                options={[
                  { label: "Google Gemini 1.5 Flash", value: "gemini-1.5-flash" },
                  { label: "Google Gemini 1.5 Pro", value: "gemini-1.5-pro" },
                ]}
                style={{ width: "100%" }}
              />
            </div>
            {textField("text", "Input Text", "{{input}}")}
            {textField("fieldsToExtract", "Target JSON Fields (comma-separated)", "name, email, priority, intent, sentiment")}
          </Space>
        );
      case "SLACK":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("webhookUrl", "Slack Webhook URL", "https://hooks.slack.com/services/...")}
            {textField("channel", "Channel (Optional)", "#general")}
            {textField("message", "Message (use {{input}} for dynamic data)", "Workflow alert: {{input}}")}
          </Space>
        );
      case "DISCORD":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("webhookUrl", "Discord Webhook URL", "https://discord.com/api/webhooks/...")}
            {textField("username", "Bot Username", "Unified Bot")}
            {textField("content", "Content / Message", "Alert: {{input}}")}
          </Space>
        );
      case "TELEGRAM":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("botToken", "Telegram Bot Token", "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11")}
            {textField("chatId", "Chat ID / Channel username", "-100123456789 or @channel")}
            {textField("text", "Message Text", "Telegram alert: {{input}}")}
          </Space>
        );
      case "GITHUB":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("token", "GitHub Personal Access Token", "ghp_xxxxxxxxxxxx")}
            {textField("owner", "Repository Owner / Org", "octocat")}
            {textField("repo", "Repository Name", "Hello-World")}
            {textField("title", "Issue Title", "Automated Task Issue")}
            {textField("body", "Issue Body Markdown", "Reported from workflow:\n{{input}}")}
          </Space>
        );
      case "GOOGLE_SHEETS":
        return (
          <Space direction="vertical" style={{ width: "100%" }}>
            {textField("spreadsheetId", "Spreadsheet ID", "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms")}
            {textField("webhookUrl", "Google Apps Script Webhook URL", "https://script.google.com/macros/s/.../exec")}
            {textField("rowValues", "Row Values (Comma-separated, {{input}} supported)", "Timestamp, Status, {{input}}")}
          </Space>
        );
      default:
        return null;
    }
  };

  const restoreSelectedVersion = async (versionNumber: number) => {
    if (!workflowId) {
      return;
    }
    try {
      await restoreVersion({ id: workflowId, versionNumber }).unwrap();
      message.success(`Restored workflow v${versionNumber}`);
    } catch {
      message.error("Workflow version could not be restored");
    }
  };

  const deleteSelectedNode = () => {
    if (!selectedNode || selectedNode.id === "start") {
      return;
    }
    setNodes((items) => items.filter((node) => node.id !== selectedNode.id));
    setEdges((items) => items.filter((edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id));
    setSelectedNodeId("start");
  };

  return (
    <div>
      <div className="page-title-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Space direction="vertical" size={2}>
          <Typography.Title level={2} style={{ marginBottom: 0 }}>{workflowId ? "Edit Workflow" : "Workflow Designer"}</Typography.Title>
          {workflowId ? <Typography.Text type="secondary">Auto-save: {autosaveStatus}</Typography.Text> : null}
        </Space>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(ROUTES.workflows)}>
            Back to Workflows
          </Button>
        </Space>
      </div>
      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={workflowSchema}
        onSubmit={async (values) => {
          try {
            const definition = JSON.stringify({ nodes, edges }, null, 2);
            const payload = { ...values, definition };
            if (workflowId) {
              await updateWorkflow({ id: workflowId, payload }).unwrap();
              message.success("Workflow updated");
            } else {
              await createWorkflow(payload).unwrap();
              message.success("Workflow created");
            }
            navigate("/workflows");
          } catch (error) {
            message.error(getErrorMessage(error));
          }
        }}
      >
        {({ handleChange, handleSubmit, setFieldValue, values }) => (
          (() => {
            latestValuesRef.current = values;
            setFieldValueRef.current = setFieldValue;
            return (
          <form onSubmit={handleSubmit}>
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={8}>
                <Card title="Workflow Metadata">
                  <Space direction="vertical" style={{ width: "100%" }}>
                    <Input name="name" placeholder="Workflow name" value={values.name} onChange={handleChange} />
                    <Input.TextArea name="description" rows={4} placeholder="Description" value={values.description} onChange={handleChange} />
                    <Select
                      value={values.status as WorkflowStatus}
                      onChange={(value) => setFieldValue("status", value)}
                      options={["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"].map((value) => ({ value, label: value }))}
                    />
                    <Button type="primary" htmlType="submit" loading={creating || updating}>
                      Save Workflow
                    </Button>
                    <Space wrap>
                      <Button
                        type="primary"
                        icon={<RobotOutlined />}
                        style={{
                          background: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)",
                          borderColor: "transparent",
                          fontWeight: 600,
                        }}
                        onClick={() => setIsAiModalOpen(true)}
                      >
                        AI Copilot
                      </Button>
                      <Button icon={<PlayCircleOutlined />} onClick={runTest}>
                        Test Run
                      </Button>
                      <Button icon={<DownloadOutlined />} onClick={() => exportWorkflow(values)}>
                        Export JSON
                      </Button>
                      <Upload
                        accept="application/json,.json"
                        showUploadList={false}
                        beforeUpload={(file) => {
                          void importWorkflow(file, setFieldValue);
                          return false;
                        }}
                      >
                        <Button icon={<UploadOutlined />}>Import JSON</Button>
                      </Upload>
                    </Space>
                  </Space>
                </Card>
                <Card title="Debug Input" style={{ marginTop: 16 }}>
                  <Input.TextArea
                    rows={6}
                    value={testInput}
                    onChange={(event) => setTestInput(event.target.value)}
                    placeholder='{"status":"success","items":[{"id":1}]}'
                  />
                </Card>
                {workflowId ? (
                  <Card title="Versions & Webhook" style={{ marginTop: 16 }}>
                    <Space direction="vertical" style={{ width: "100%" }}>
                      <Select
                        placeholder="Restore past version"
                        loading={restoring}
                        onChange={restoreSelectedVersion}
                        options={(versions?.data ?? []).map((version) => ({
                          label: `v${version.versionNumber} - ${version.name}`,
                          value: version.versionNumber,
                        }))}
                      />
                      {webhook?.data ? (
                        <Space direction="vertical" style={{ width: "100%" }}>
                          <Input readOnly value={webhook.data.url} />
                          <Input.Password readOnly value={webhook.data.signingSecret} visibilityToggle={false} />
                          <Typography.Text type="secondary">
                            Send {webhook.data.timestampHeader} as epoch seconds and {webhook.data.signatureHeader} as HMAC-SHA256 of
                            {" "}<code>{`timestamp.payload`}</code> using the signing secret.
                          </Typography.Text>
                        </Space>
                      ) : (
                        <Typography.Text type="secondary">Add a Webhook Trigger and save to generate a secure URL.</Typography.Text>
                      )}
                    </Space>
                  </Card>
                ) : null}
                <Card title="Selected Tool" style={{ marginTop: 16 }}>
                  {selectedNode ? (
                    <Space direction="vertical" style={{ width: "100%" }}>
                      <Typography.Text type="secondary">Configure the node that will be saved as an executable task.</Typography.Text>
                      <Input
                        value={selectedNode.data.label}
                        disabled={selectedNode.id === "start"}
                        onChange={(event) => updateSelectedNode({ label: event.target.value })}
                        placeholder="Tool label"
                      />
                      <Select
                        value={selectedNode.data.type}
                        disabled={selectedNode.id === "start"}
                        onChange={(value) => updateSelectedNode({ type: value })}
                        options={catalogGroups.flatMap((group) => group.tools.map((tool) => ({ label: tool.title, value: tool.type })))}
                      />
                      <Row gutter={8}>
                        <Col span={12}>
                          <Typography.Text type="secondary">Retries</Typography.Text>
                          <InputNumber
                            min={0}
                            max={10}
                            value={selectedNode.data.retryCount ?? 0}
                            disabled={selectedNode.id === "start"}
                            onChange={(value) => updateSelectedNode({ retryCount: value ?? 0 })}
                            style={{ width: "100%" }}
                          />
                        </Col>
                        <Col span={12}>
                          <Typography.Text type="secondary">Backoff seconds</Typography.Text>
                          <InputNumber
                            min={0}
                            max={300}
                            value={selectedNode.data.retryBackoffSeconds ?? 0}
                            disabled={selectedNode.id === "start"}
                            onChange={(value) => {
                              const retryBackoffSeconds = value ?? 0;
                              updateSelectedNode({
                                retryBackoffSeconds,
                                config: mergeRetryConfig(selectedNode.data.config, retryBackoffSeconds),
                              });
                            }}
                            style={{ width: "100%" }}
                          />
                        </Col>
                      </Row>
                      {renderConfigForm()}
                      <Input.TextArea
                        rows={7}
                        value={selectedNode.data.config ?? "{}"}
                        onChange={(event) => updateSelectedNode({ config: event.target.value })}
                        placeholder='{"url":"https://api.example.com"}'
                      />
                      <Button danger disabled={selectedNode.id === "start"} onClick={deleteSelectedNode}>
                        Delete Selected Tool
                      </Button>
                    </Space>
                  ) : (
                    <Typography.Text type="secondary">Select a node from the canvas to edit it.</Typography.Text>
                  )}
                </Card>
              </Col>
              <Col xs={24} lg={16}>
                <Card
                  title={
                    <Space>
                      <span>Visual DAG Designer</span>
                      <Tag color="cyan">{nodes.length} nodes</Tag>
                    </Space>
                  }
                  extra={
                    <Space>
                      <Button
                        size="small"
                        type="primary"
                        icon={<RobotOutlined />}
                        style={{
                          background: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)",
                          borderColor: "transparent",
                          fontWeight: 600,
                        }}
                        onClick={() => setIsAiModalOpen(true)}
                      >
                        AI Copilot
                      </Button>
                      <Input

                        allowClear
                        placeholder="Filter tools..."
                        prefix={<SearchOutlined />}
                        value={toolSearch}
                        onChange={(e) => setToolSearch(e.target.value)}
                        style={{ width: 170 }}
                        size="small"
                      />
                      <Button
                        size="small"
                        icon={<AlignCenterOutlined />}
                        onClick={autoLayoutDAG}
                      >
                        Auto-Align
                      </Button>
                    </Space>
                  }
                >
                  <Collapse
                    ghost
                    className="tool-palette"
                    defaultActiveKey={["Triggers", "Logic", "Actions"]}
                    items={filteredCatalogGroups.map((group) => ({
                      key: group.category,
                      label: `${group.category} (${group.tools.length})`,
                      children: (
                        <div className="designer-toolbar">
                          {group.tools.map((tool) => (
                            <Button key={tool.type} size="small" onClick={() => addTaskNode(tool.type as WorkflowNodeData["type"])}>
                              + {tool.title}
                            </Button>
                          ))}
                        </div>
                      ),
                    }))}
                  />
                  <div className="designer-shell">
                    <ReactFlow
                      nodes={nodes}
                      edges={edges}
                      nodeTypes={nodeTypes}
                      onNodesChange={onNodesChange}
                      onEdgesChange={onEdgesChange}
                      onConnect={onConnect}
                      onNodeClick={(_, node) => setSelectedNodeId(node.id)}
                      fitView
                    >
                      <MiniMap />
                      <Controls />
                      <Background />
                    </ReactFlow>
                  </div>
                </Card>
              </Col>
            </Row>
          </form>
            );
          })()
        )}
      </Formik>
      <Modal
        title="Workflow Test Run"
        open={debugOpen}
        onCancel={() => setDebugOpen(false)}
        footer={<Button onClick={() => setDebugOpen(false)}>Close</Button>}
        width={920}
      >
        <Table
          rowKey="nodeId"
          dataSource={testResults}
          pagination={false}
          columns={[
            { title: "Node", dataIndex: "label" },
            { title: "Type", dataIndex: "type", render: (value) => <Tag>{value}</Tag> },
            {
              title: "Status",
              dataIndex: "status",
              render: (value) => <Tag color={value === "SUCCESS" ? "green" : "red"}>{value}</Tag>,
            },
            {
              title: "Output / Error",
              render: (_, record) => (
                <pre className="debug-output">{JSON.stringify(record.output ?? record.error, null, 2)}</pre>
              ),
            },
          ]}
        />
      </Modal>

      {/* AI Workflow Copilot Modal */}
      <Modal
        title={
          <Space align="center">
            <RobotOutlined style={{ color: "#8b5cf6", fontSize: 20 }} />
            <span style={{ fontWeight: 600 }}>AI Workflow Copilot</span>
            <Tag color="purple">Gemini Powered</Tag>
          </Space>
        }
        open={isAiModalOpen}
        onCancel={() => setIsAiModalOpen(false)}
        width={720}
        footer={[
          <Button key="close" onClick={() => setIsAiModalOpen(false)}>
            Cancel
          </Button>,
          aiResult && (
            <Button
              key="apply"
              type="primary"
              icon={<ThunderboltOutlined />}
              style={{
                background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                borderColor: "transparent",
              }}
              onClick={handleApplyAiWorkflow}
            >
              Apply to Canvas
            </Button>
          ),
          <Button
            key="generate"
            type={aiResult ? "default" : "primary"}
            icon={<RobotOutlined />}
            loading={isGeneratingAi}
            onClick={handleGenerateAi}
          >
            {aiResult ? "Regenerate" : "Generate Workflow"}
          </Button>,
        ]}
      >
        <Typography.Paragraph type="secondary">
          Describe the automation you want to create in natural language. Gemini AI will configure the trigger, logic, app connectors, and pipeline connections into a production-ready DAG.
        </Typography.Paragraph>

        <Typography.Text strong>Describe your workflow:</Typography.Text>
        <Input.TextArea
          rows={4}
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder="e.g. When a Stripe webhook arrives, extract customer name and amount using Gemini AI, notify #sales channel in Slack, and send a confirmation email."
          style={{ marginTop: 6, marginBottom: 12 }}
          onPressEnter={(e) => {
            if (e.ctrlKey || e.metaKey) {
              void handleGenerateAi();
            }
          }}
        />

        <div style={{ marginBottom: 16 }}>
          <Typography.Text type="secondary" style={{ fontSize: 12, display: "block", marginBottom: 6 }}>
            Or pick an example prompt:
          </Typography.Text>
          <Space wrap size={[6, 6]}>
            {[
              "Stripe webhook -> Gemini AI triage -> Slack alert",
              "Daily 9 AM cron -> Fetch API -> Append to Google Sheets",
              "GitHub webhook -> Extract bug title with AI -> Discord notify",
              "Customer form webhook -> Send auto email reply -> Slack alert",
            ].map((example) => (
              <Tag
                key={example}
                style={{ cursor: "pointer", padding: "3px 8px", borderRadius: 12 }}
                onClick={() => setAiPrompt(example)}
              >
                💡 {example}
              </Tag>
            ))}
          </Space>
        </div>

        {aiResult && (
          <Card
            size="small"
            style={{
              marginTop: 16,
              borderRadius: 8,
              border: "1px solid #c7d2fe",
              background: "rgba(99, 102, 241, 0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div>
                <Typography.Title level={5} style={{ margin: 0, color: "#4338ca" }}>
                  {aiResult.name}
                </Typography.Title>
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  {aiResult.description}
                </Typography.Text>
              </div>
              <Space>
                <Tag color="blue">{aiResult.nodeCount} Nodes</Tag>
                <Tag color="cyan">{aiResult.edgeCount} Edges</Tag>
              </Space>
            </div>

            <Divider style={{ margin: "8px 0" }} />

            <Typography.Text strong style={{ fontSize: 12 }}>
              Generated Pipeline Steps:
            </Typography.Text>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6, alignItems: "center" }}>
              {aiResult.suggestedSteps.map((step, idx) => (
                <span key={step} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Tag color="purple" style={{ margin: 0 }}>
                    {idx + 1}. {step}
                  </Tag>
                  {idx < aiResult.suggestedSteps.length - 1 && <span style={{ color: "#9ca3af" }}>→</span>}
                </span>
              ))}
            </div>
          </Card>
        )}
      </Modal>
    </div>

  );
}
