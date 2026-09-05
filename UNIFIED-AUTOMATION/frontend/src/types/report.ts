export type ExecutionLog = {
  id: number;
  workflowId: number;
  workflowName: string;
  taskId?: number | null;
  taskName?: string | null;
  status: "RUNNING" | "PAUSED" | "SUCCESS" | "FAILED" | "TIMEOUT";
  inputData?: string | null;
  outputData?: string | null;
  errorMessage?: string | null;
  startedAt?: string;
  completedAt?: string | null;
  executionTimeMs?: number | null;
};

export type ReportSummary = {
  workflowCount: number;
  activeWorkflowCount: number;
  taskCount: number;
  userCount: number;
  successExecutions: number;
  failedExecutions: number;
  recentExecutions: ExecutionLog[];
};
