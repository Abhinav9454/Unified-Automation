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
  }),
});

export const { useGetReportSummaryQuery, useGetWorkflowExecutionsQuery } = reportsApi;
