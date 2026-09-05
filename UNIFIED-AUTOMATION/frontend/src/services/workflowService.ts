import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type {
  Workflow,
  WorkflowExecutionResult,
  WorkflowFormValues,
  WorkflowStatus,
  WorkflowVersion,
  WorkflowWebhook,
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
    executeWorkflow: builder.mutation<ApiResponse<WorkflowExecutionResult>, number>({
      query: (id) => ({ url: `/workflows/${id}/execute`, method: "POST" }),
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
  }),
});

export const {
  useCreateWorkflowMutation,
  useDeleteWorkflowMutation,
  useDuplicateWorkflowMutation,
  useExecuteWorkflowMutation,
  useGetWorkflowQuery,
  useGetWorkflowVersionsQuery,
  useGetWorkflowWebhookQuery,
  useGetWorkflowsQuery,
  useRestoreWorkflowVersionMutation,
  useUpdateWorkflowStatusMutation,
  useUpdateWorkflowMutation,
} = workflowsApi;
