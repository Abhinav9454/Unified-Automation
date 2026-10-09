export type ApprovalRequest = {
  id: number;
  workflowId?: number | null;
  workflowName?: string | null;
  taskId?: number | null;
  taskName?: string | null;
  requestedByUsername?: string | null;
  requestedByEmail?: string | null;
  requestType?: string | null;
  inputPayload?: string | null;
  approverEmail?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  decisionNote?: string | null;
  createdAt?: string;
  decidedAt?: string | null;
};

export type PendingCounts = {
  pendingApprovals: number;
  pendingUsers: number;
  totalPending: number;
};
