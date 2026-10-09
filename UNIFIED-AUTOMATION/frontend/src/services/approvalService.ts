import type { ApiResponse } from "../types/api";
import type { ApprovalRequest, PendingCounts } from "../types/approval";
import { api } from "./api";

export const approvalApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getApprovals: builder.query<ApiResponse<ApprovalRequest[]>, void>({
      query: () => ({ url: "/approvals" }),
      providesTags: ["Approval"],
    }),
    getPendingCounts: builder.query<ApiResponse<PendingCounts>, void>({
      query: () => ({ url: "/approvals/pending-counts" }),
      providesTags: ["Approval", "User"],
    }),
    requestExecution: builder.mutation<ApiResponse<ApprovalRequest>, { workflowId: number; inputPayload?: string }>({
      query: ({ workflowId, inputPayload }) => ({
        url: `/approvals/request-execution/${workflowId}`,
        method: "POST",
        data: inputPayload ? { inputPayload } : {},
      }),
      invalidatesTags: ["Approval", "Workflow", "Task"],
    }),
    decideApproval: builder.mutation<ApiResponse<ApprovalRequest>, { id: number; approved: boolean; note?: string }>({
      query: ({ id, approved, note }) => ({
        url: `/approvals/${id}/decision`,
        method: "POST",
        params: { approved, note },
      }),
      invalidatesTags: ["Approval", "Workflow", "Task", "Report", "User"],
    }),
  }),
});

export const {
  useDecideApprovalMutation,
  useGetApprovalsQuery,
  useGetPendingCountsQuery,
  useRequestExecutionMutation,
} = approvalApi;
