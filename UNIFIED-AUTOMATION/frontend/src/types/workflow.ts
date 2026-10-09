export type WorkflowStatus = "DRAFT" | "ACTIVE" | "PAUSED" | "ARCHIVED";

export type Workflow = {
  id: number;
  name: string;
  description?: string;
  definition?: string;
  status: WorkflowStatus;
  createdById?: number | null;
  createdByUsername?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type WorkflowFormValues = {
  name: string;
  description?: string;
  definition?: string;
  status?: WorkflowStatus;
};

export type WorkflowExecutionResult = {
  workflowId: number;
  workflowExecutionLogId: number;
  status: "RUNNING" | "PAUSED" | "SUCCESS" | "FAILED" | "TIMEOUT";
  message: string;
  executionTimeMs?: number | null;
};

export type WorkflowExecutionEvent = {
  workflowId: number;
  taskId?: number | null;
  taskName?: string | null;
  status: "RUNNING" | "PAUSED" | "SUCCESS" | "FAILED" | "TIMEOUT";
  message: string;
  timestamp: string;
};

import type { TaskType } from "./task";

export type WorkflowNodeData = {
  label: string;
  type: TaskType | string;
  config?: string;
  retryCount?: number;
  retryBackoffSeconds?: number;
};

export type WorkflowTestNodeResult = {
  nodeId: string;
  label: string;
  type: TaskType | string;
  status: "SUCCESS" | "FAILED" | "SKIPPED";
  output?: unknown;
  error?: string;
};

export type WorkflowVersion = {
  id: number;
  workflowId: number;
  versionNumber: number;
  name: string;
  description?: string | null;
  definition?: string | null;
  createdByUsername?: string | null;
  createdAt?: string;
};

export type WorkflowWebhook = {
  workflowId: number;
  token: string;
  url: string;
  signingSecret: string;
  signatureHeader: string;
  timestampHeader: string;
  active: boolean;
  lastTriggeredAt?: string | null;
  createdAt?: string;
};

export type WorkflowAiGenerateRequest = {
  prompt: string;
};

export type WorkflowAiGenerateResponse = {
  name: string;
  description: string;
  definition: string;
  suggestedSteps: string[];
  nodeCount: number;
  edgeCount: number;
};

export type WorkflowExportBlueprint = {
  blueprintVersion: string;
  exportedAt: string;
  source: string;
  name: string;
  description?: string;
  status?: string;
  definition: unknown;
  nodeCount: number;
  edgeCount: number;
  stepNames: string[];
};

export type WorkflowBatchExportBundle = {
  bundleVersion: string;
  exportedAt: string;
  source: string;
  totalWorkflows: number;
  workflows: WorkflowExportBlueprint[];
};

export type FieldMappingRule = {
  sourcePath: string;
  targetField: string;
  defaultValue?: string;
};

export type WebhookTransformPreviewRequest = {
  samplePayload: string;
  fieldMappings?: FieldMappingRule[];
  mappings?: Record<string, string>;
  extractPath?: string;
};

export type WebhookTransformPreviewResponse = {
  transformed: Record<string, unknown>;
  fieldsMapped: number;
  warnings: string[];
};

