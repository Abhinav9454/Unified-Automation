export type SystemSettings = {
  schedulerTimezone: string;
  workflowSchedulerEnabled: boolean;
  webhookBaseUrl: string;
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpPassword: string;
  smtpFromEmail: string;
  defaultExecutionTimeoutSeconds: string;
};

export type SmtpTestRequest = {
  smtpHost: string;
  smtpPort: number;
  smtpUsername: string;
  smtpPassword: string;
  smtpFromEmail: string;
  recipientEmail: string;
};
