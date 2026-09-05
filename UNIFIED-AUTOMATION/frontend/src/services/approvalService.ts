import type { ApiResponse } from "../types/api";
import type { ApprovalRequest } from "../types/approval";
import { api } from "./api";

export const approvalApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getApprovals: builder.query<ApiResponse<ApprovalRequest[]>, void>({
      query: () => ({ url: "/approvals" }),
      providesTags: ["Approval"],
    }),
    decideApproval: builder.mutation<ApiResponse<ApprovalRequest>, { id: number; approved: boolean; note?: string }>({
      query: ({ id, approved, note }) => ({
        url: `/approvals/${id}/decision`,
        method: "POST",
        params: { approved, note },
      }),
      invalidatesTags: ["Approval", "Workflow", "Task", "Report"],
    }),
  }),
});

export const { useDecideApprovalMutation, useGetApprovalsQuery } = approvalApi;
