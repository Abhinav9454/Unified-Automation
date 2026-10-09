import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type {
  Workflow,
  WorkflowAiGenerateRequest,
  WorkflowAiGenerateResponse,
  WorkflowExecutionResult,
  WorkflowFormValues,
  WorkflowStatus,
  WorkflowVersion,
  WorkflowWebhook,
  WorkflowExportBlueprint,
  WorkflowBatchExportBundle,
  WebhookTransformPreviewRequest,
  WebhookTransformPreviewResponse,
} from "../types/workflow";


export const workflowsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getWorkflows: builder.query<ApiResponse<Workflow[]>, void>({
      query: () => ({ url: "/workflows" }),
      providesTags: ["Workflow"],
    }),
    getWorkflow: builder.query<ApiResponse<Workflow>, number>({
      query: (id) => ({ url: `/workflows/${id}` }),
      providesTags: ["Workflow"],
    }),
    createWorkflow: builder.mutation<ApiResponse<Workflow>, WorkflowFormValues>({
      query: (body) => ({ url: "/workflows", method: "POST", data: body }),
      invalidatesTags: ["Workflow"],
    }),
    updateWorkflow: builder.mutation<ApiResponse<Workflow>, { id: number; payload: WorkflowFormValues }>({
      query: ({ id, payload }) => ({ url: `/workflows/${id}`, method: "PUT", data: payload }),
      invalidatesTags: ["Workflow"],
    }),
    updateWorkflowStatus: builder.mutation<ApiResponse<Workflow>, { id: number; status: WorkflowStatus }>({
      query: ({ id, status }) => ({ url: `/workflows/${id}/status/${status}`, method: "POST" }),
      invalidatesTags: ["Workflow", "Report"],
    }),
    deleteWorkflow: builder.mutation<ApiResponse<null>, number>({
      query: (id) => ({ url: `/workflows/${id}`, method: "DELETE" }),
      invalidatesTags: ["Workflow", "Task", "Report"],
    }),
    duplicateWorkflow: builder.mutation<ApiResponse<Workflow>, number>({
      query: (id) => ({ url: `/workflows/${id}/duplicate`, method: "POST" }),
      invalidatesTags: ["Workflow", "Task", "Report"],
    }),
    executeWorkflow: builder.mutation<ApiResponse<WorkflowExecutionResult>, { id: number; inputPayload?: string } | number>({
      query: (arg) => {
        const id = typeof arg === "number" ? arg : arg.id;
        const data = typeof arg === "object" && arg.inputPayload ? { inputPayload: arg.inputPayload } : undefined;
        return { url: `/workflows/${id}/execute`, method: "POST", data };
      },
      invalidatesTags: ["Report", "Workflow"],
    }),
    getWorkflowVersions: builder.query<ApiResponse<WorkflowVersion[]>, number>({
      query: (id) => ({ url: `/workflows/${id}/versions` }),
      providesTags: ["Workflow"],
    }),
    restoreWorkflowVersion: builder.mutation<ApiResponse<Workflow>, { id: number; versionNumber: number }>({
      query: ({ id, versionNumber }) => ({ url: `/workflows/${id}/versions/${versionNumber}/restore`, method: "POST" }),
      invalidatesTags: ["Workflow", "Task", "Report"],
    }),
    getWorkflowWebhook: builder.query<ApiResponse<WorkflowWebhook>, number>({
      query: (id) => ({ url: `/workflows/${id}/webhook` }),
      providesTags: ["Workflow"],
    }),
    simulateWebhook: builder.mutation<
      ApiResponse<{
        workflowId: number;
        workflowName: string;
        token: string;
        webhookUrl: string;
        signingSecret: string;
        timestamp: string;
        signature: string;
        expectedSignature: string;
        signatureValid: boolean;
        signatureError?: string | null;
        durationMs: number;
        headersSent: Record<string, string>;
        status: string;
        message: string;
        executionId?: number | null;
      }>,
      { id: number; payload?: unknown; signature?: string; timestamp?: string; bypassSignature?: boolean }
    >({
      query: ({ id, ...body }) => ({
        url: `/workflows/${id}/simulate-webhook`,
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Workflow", "Report"],
    }),
    generateWorkflowAi: builder.mutation<ApiResponse<WorkflowAiGenerateResponse>, WorkflowAiGenerateRequest>({
      query: (body) => ({
        url: "/workflows/ai-generate",
        method: "POST",
        data: body,
      }),
    }),
    exportWorkflow: builder.query<ApiResponse<WorkflowExportBlueprint>, number>({
      query: (id) => ({ url: `/workflows/${id}/export` }),
    }),
    exportWorkflowBatch: builder.mutation<ApiResponse<WorkflowBatchExportBundle>, number[]>({
      query: (ids) => ({
        url: "/workflows/export-batch",
        method: "POST",
        data: ids,
      }),
    }),
    importWorkflowBundle: builder.mutation<ApiResponse<Workflow[]>, unknown>({
      query: (payload) => ({
        url: "/workflows/import-bundle",
        method: "POST",
        data: payload,
      }),
      invalidatesTags: ["Workflow", "Report"],
    }),
    previewWebhookTransform: builder.mutation<ApiResponse<WebhookTransformPreviewResponse>, WebhookTransformPreviewRequest>({
      query: (payload) => ({
        url: "/workflows/transform-preview",
        method: "POST",
        data: payload,
      }),
    }),
    retryFailedExecution: builder.mutation<
      ApiResponse<WorkflowExecutionResult>,
      { id: number; executionLogId: number; payload?: string }
    >({
      query: ({ id, executionLogId, payload }) => ({
        url: `/workflows/${id}/retry-failed/${executionLogId}`,
        method: "POST",
        data: payload ? { payload } : undefined,
      }),
      invalidatesTags: ["Workflow", "Report"],
    }),
  }),
});

export const {
  useCreateWorkflowMutation,
  useDeleteWorkflowMutation,
  useDuplicateWorkflowMutation,
  useExecuteWorkflowMutation,
  useGenerateWorkflowAiMutation,
  useExportWorkflowQuery,
  useLazyExportWorkflowQuery,
  useExportWorkflowBatchMutation,
  useImportWorkflowBundleMutation,
  usePreviewWebhookTransformMutation,
  useRetryFailedExecutionMutation,
  useGetWorkflowQuery,
  useGetWorkflowVersionsQuery,
  useGetWorkflowWebhookQuery,
  useGetWorkflowsQuery,
  useRestoreWorkflowVersionMutation,
  useSimulateWebhookMutation,
  useUpdateWorkflowStatusMutation,
  useUpdateWorkflowMutation,
} = workflowsApi;

