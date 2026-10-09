import type { TaskType } from "../types/task";

export const APP_NAME = "Unified Automation";
export const ACCESS_TOKEN_KEY = "ua_access_token";
export const REFRESH_TOKEN_KEY = "ua_refresh_token";

export const ROUTES = {
  home: "/",
  dashboard: "/dashboard",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  analytics: "/analytics",
  templates: "/templates",
  developer: "/developer",
  tools: "/tools",
  workflows: "/workflows",
  workflowNew: "/workflows/new",
  tasks: "/tasks",
  reports: "/reports",
  dlq: "/dlq",
  adminOrganizations: "/admin/organizations",
  adminApiKeys: "/admin/api-keys",
  adminUsers: "/admin/users",
  adminRoles: "/admin/roles",
  adminSettings: "/admin/settings",
  credentials: "/credentials",
  auditLogs: "/audit-logs",
  invites: "/invites",
  approvals: "/approvals",
  profile: "/profile",
  billing: "/billing",
} as const;

export const TASK_NODE_TYPES: { label: string; value: TaskType }[] = [
  { label: "HTTP Task", value: "HTTP" },
  { label: "Webhook Trigger", value: "WEBHOOK" },
  { label: "Cron Trigger", value: "CRON_TRIGGER" },
  { label: "Condition Branch", value: "CONDITION" },
  { label: "For-Each Loop", value: "LOOP" },
  { label: "Delay / Wait", value: "DELAY" },
  { label: "Script Task", value: "SCRIPT" },
  { label: "Email Task", value: "EMAIL" },
  { label: "Database Task", value: "DATABASE" },
  { label: "Data Transform", value: "TRANSFORM" },
  { label: "Approval Step", value: "APPROVAL" },
  { label: "Notification", value: "NOTIFICATION" },
  { label: "Sub-Workflow", value: "SUB_WORKFLOW" },
  { label: "AI Prompt / Generate", value: "AI_PROMPT" },
  { label: "AI Summarizer", value: "AI_SUMMARIZE" },
  { label: "AI Structured Extract", value: "AI_EXTRACT" },
  { label: "Slack Notification", value: "SLACK" },
  { label: "Discord Webhook", value: "DISCORD" },
  { label: "Telegram Bot Alert", value: "TELEGRAM" },
  { label: "GitHub Issue / Action", value: "GITHUB" },
  { label: "Google Sheets Row", value: "GOOGLE_SHEETS" },
];

export const TOOL_CATALOG = [
  {
    category: "App Connectors",
    tools: [
      { type: "SLACK", title: "Slack", description: "Post notifications, alert messages, and workflow summaries to Slack channels." },
      { type: "DISCORD", title: "Discord", description: "Trigger rich embeds and webhook alerts in Discord community channels." },
      { type: "TELEGRAM", title: "Telegram", description: "Send instant alerts and updates via Telegram Bot API directly to chat IDs." },
      { type: "GITHUB", title: "GitHub", description: "Create issues, track bugs, or automate repository actions." },
      { type: "GOOGLE_SHEETS", title: "Google Sheets", description: "Append rows, log form inputs, and synchronize data into spreadsheets." },
    ],
  },
  {
    category: "AI & Intelligence",
    tools: [
      { type: "AI_PROMPT", title: "AI Prompt / Generate", description: "Use Gemini or LLMs to generate text, draft responses, or reason over data." },
      { type: "AI_SUMMARIZE", title: "AI Summarizer", description: "Summarize long documents, customer feedback, emails, or logs." },
      { type: "AI_EXTRACT", title: "AI Structured Extract", description: "Extract structured JSON, key entities, or fields from unstructured text." },
    ],
  },
  {
    category: "Triggers",
    tools: [
      { type: "WEBHOOK", title: "Webhook Trigger", description: "Start a workflow from your SaaS app, external service, or client portal." },
      { type: "CRON_TRIGGER", title: "Cron Trigger", description: "Run active workflows automatically from a Quartz cron schedule." },
      { type: "HTTP", title: "HTTP Request", description: "Call APIs, send payloads, and connect product backends." },
    ],
  },
  {
    category: "Logic",
    tools: [
      { type: "CONDITION", title: "Condition Branch", description: "Route automations based on status, plan, amount, or custom fields." },
      { type: "LOOP", title: "For-Each Loop", description: "Iterate over an array and run downstream nodes for every item." },
      { type: "DELAY", title: "Delay / Wait", description: "Pause execution for retries, follow-ups, reminders, or SLA windows." },
      { type: "TRANSFORM", title: "Data Transform", description: "Shape incoming data before sending it to another tool." },
    ],
  },
  {
    category: "Actions",
    tools: [
      { type: "EMAIL", title: "Email", description: "Send onboarding, reports, and notification emails." },
      { type: "DATABASE", title: "Database", description: "Read or write records for internal operations." },
      { type: "SCRIPT", title: "Script", description: "Run controlled custom logic for advanced automation." },
      { type: "APPROVAL", title: "Approval", description: "Pause for human approval before continuing sensitive actions." },
      { type: "NOTIFICATION", title: "Notification", description: "Notify teams, admins, or customers about workflow events." },
      { type: "SUB_WORKFLOW", title: "Sub-Workflow", description: "Call a reusable workflow from this automation." },
    ],
  },
] as const;
