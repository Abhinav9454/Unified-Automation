export type ApprovalRequest = {
  id: number;
  workflowId: number;
  workflowName: string;
  taskId: number;
  taskName: string;
  approverEmail?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  decisionNote?: string | null;
  createdAt?: string;
  decidedAt?: string | null;
};
