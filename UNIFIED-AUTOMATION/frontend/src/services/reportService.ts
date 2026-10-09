import { api } from "./api";
import type { ApiResponse } from "../types/api";
import type { ExecutionLog, ReportSummary } from "../types/report";

export const reportsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getReportSummary: builder.query<ApiResponse<ReportSummary>, void>({
      query: () => ({ url: "/reports/summary" }),
      providesTags: ["Report"],
    }),
    getWorkflowExecutions: builder.query<ApiResponse<ExecutionLog[]>, number>({
      query: (workflowId) => ({ url: `/reports/workflows/${workflowId}/executions` }),
      providesTags: ["Report"],
    }),
    getDlqLogs: builder.query<ApiResponse<ExecutionLog[]>, void>({
      query: () => ({ url: "/reports/dlq" }),
      providesTags: ["Report", "Workflow"],
    }),
  }),
});

export const { useGetReportSummaryQuery, useGetWorkflowExecutionsQuery, useGetDlqLogsQuery } = reportsApi;
