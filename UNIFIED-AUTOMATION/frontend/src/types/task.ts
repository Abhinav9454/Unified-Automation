export type TaskType =
  | "HTTP"
  | "WEBHOOK"
  | "CRON_TRIGGER"
  | "CONDITION"
  | "LOOP"
  | "DELAY"
  | "SCRIPT"
  | "EMAIL"
  | "DATABASE"
  | "TRANSFORM"
  | "APPROVAL"
  | "NOTIFICATION"
  | "SUB_WORKFLOW"
  | "CUSTOM_TOOL"
  | "AI_PROMPT"
  | "AI_SUMMARIZE"
  | "AI_EXTRACT"
  | "SLACK"
  | "DISCORD"
  | "TELEGRAM"
  | "GITHUB"
  | "GOOGLE_SHEETS";

export type Task = {
  id: number;
  workflowId: number;
  workflowName?: string;
  name: string;
  type: TaskType;
  config?: string | null;
  orderIndex?: number | null;
  retryCount?: number | null;
  timeoutSeconds?: number | null;
};

export type TaskFormValues = {
  workflowId: number;
  name: string;
  type: TaskType;
  config?: string;
  orderIndex?: number;
  retryCount?: number;
  timeoutSeconds?: number;
};
