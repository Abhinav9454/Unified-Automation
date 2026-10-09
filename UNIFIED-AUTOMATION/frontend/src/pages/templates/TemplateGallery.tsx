import {
  ApiOutlined,
  BranchesOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  CodeOutlined,
  DatabaseOutlined,
  EyeOutlined,
  GithubOutlined,
  MailOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  RightOutlined,
  RobotOutlined,
  RocketOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  SendOutlined,
  SlackOutlined,
  TableOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Badge,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Tag,
  Typography,
} from "antd";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreateWorkflowMutation } from "../../services/workflowService";
import type { WorkflowFormValues } from "../../types/workflow";
import { ROUTES } from "../../utils/constants";

export interface TemplateStepDetail {
  order: number;
  name: string;
  type: string;
  description: string;
  sampleConfig: Record<string, unknown>;
}

export interface AutomationTemplate {
  key: string;
  title: string;
  category: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  estimatedMinutes: number;
  icon: JSX.Element;
  color: string;
  integrations: string[];
  stepLabels: string[];
  steps: TemplateStepDetail[];
  definition: {
    nodes: Array<{
      id: string;
      position: { x: number; y: number };
      type: string;
      data: {
        label: string;
        type: string;
        config: string;
      };
    }>;
    edges: Array<{
      id: string;
      source: string;
      target: string;
      animated?: boolean;
    }>;
  };
}

export const TEMPLATES_DATA: AutomationTemplate[] = [
  {
    key: "ai-support-ticket-triager",
    title: "AI Support Ticket Triager & Slack Alert",
    category: "Customer Support",
    description: "Ingest customer tickets via webhook, extract urgency & sentiment with Gemini AI, and dispatch prioritized alerts to Slack.",
    difficulty: "Beginner",
    estimatedMinutes: 2,
    icon: <RobotOutlined />,
    color: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
    integrations: ["Webhook", "Gemini AI", "Slack"],
    stepLabels: ["Webhook Ingest", "AI Ticket Classifier", "Slack Lead Alert"],
    steps: [
      {
        order: 1,
        name: "Ticket Webhook",
        type: "WEBHOOK",
        description: "Receives raw customer payload from Zendesk, Intercom, or custom forms.",
        sampleConfig: { method: "POST", endpoint: "/public/support-tickets" },
      },
      {
        order: 2,
        name: "AI Ticket Classifier",
        type: "AI_EXTRACT",
        description: "Evaluates ticket body to extract urgency level, user mood, problem domain, and recommended action.",
        sampleConfig: {
          model: "gemini-1.5-flash",
          fieldsToExtract: "customerName, urgency, sentiment, keyIssue, suggestedResolution",
        },
      },
      {
        order: 3,
        name: "Slack Support Alert",
        type: "SLACK",
        description: "Posts rich formatted urgency notification straight into the on-call team's channel.",
        sampleConfig: {
          channel: "#customer-support-urgent",
          message: "🚨 New Ticket: {{input.keyIssue}} | Urgency: {{input.urgency}}",
        },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 80, y: 150 },
          type: "automation",
          data: {
            label: "Ticket Webhook",
            type: "WEBHOOK",
            config: JSON.stringify({ method: "POST", endpoint: "/public/support-tickets" }, null, 2),
          },
        },
        {
          id: "node-ai-classify",
          position: { x: 380, y: 150 },
          type: "automation",
          data: {
            label: "AI Ticket Classifier",
            type: "AI_EXTRACT",
            config: JSON.stringify(
              {
                model: "gemini-1.5-flash",
                text: "{{input}}",
                fieldsToExtract: "customerName, urgency, sentiment, keyIssue, suggestedResolution",
              },
              null,
              2
            ),
          },
        },
        {
          id: "node-slack-alert",
          position: { x: 680, y: 150 },
          type: "automation",
          data: {
            label: "Slack Support Alert",
            type: "SLACK",
            config: JSON.stringify(
              {
                webhookUrl: "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
                channel: "#customer-support-urgent",
                message: "🚨 *Support Ticket Alert*\n\n*Urgency:* {{input.urgency}}\n*Customer:* {{input.customerName}}\n*Issue:* {{input.keyIssue}}\n*Action:* {{input.suggestedResolution}}",
              },
              null,
              2
            ),
          },
        },
      ],
      edges: [
        { id: "e-start-ai", source: "start", target: "node-ai-classify", animated: true },
        { id: "e-ai-slack", source: "node-ai-classify", target: "node-slack-alert", animated: true },
      ],
    },
  },
  {
    key: "smart-meeting-summarizer",
    title: "Smart Meeting Summarizer & Google Sheets Sync",
    category: "AI & Intelligence",
    description: "Accept meeting recordings or transcripts, synthesize actionable takeaways using AI, log into Google Sheets, and email leadership.",
    difficulty: "Intermediate",
    estimatedMinutes: 3,
    icon: <TableOutlined />,
    color: "linear-gradient(135deg, #059669 0%, #10b981 100%)",
    integrations: ["Webhook", "Gemini AI", "Google Sheets", "Email"],
    stepLabels: ["Transcript Ingest", "AI Summarizer", "Google Sheets", "Leadership Email"],
    steps: [
      {
        order: 1,
        name: "Transcript Webhook",
        type: "WEBHOOK",
        description: "Receives raw transcript audio notes from Zoom, Meet, or Otter.ai.",
        sampleConfig: { method: "POST" },
      },
      {
        order: 2,
        name: "AI Executive Summarizer",
        type: "AI_SUMMARIZE",
        description: "Extracts key decisions, roadblocks, action owners, and deadlocked discussions in concise bullets.",
        sampleConfig: { model: "gemini-1.5-flash", maxSentences: 4 },
      },
      {
        order: 3,
        name: "Archive to Sheets",
        type: "GOOGLE_SHEETS",
        description: "Appends the meeting summary row into the Master Executive Log spreadsheet.",
        sampleConfig: { spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms" },
      },
      {
        order: 4,
        name: "Executive Email",
        type: "EMAIL",
        description: "Broadcasts the summary to department directors and attendees.",
        sampleConfig: { to: "executives@company.com", subject: "Meeting Decisions Digest" },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 80, y: 150 },
          type: "automation",
          data: { label: "Transcript Webhook", type: "WEBHOOK", config: JSON.stringify({ method: "POST" }, null, 2) },
        },
        {
          id: "node-ai-summarize",
          position: { x: 360, y: 150 },
          type: "automation",
          data: {
            label: "AI Executive Summarizer",
            type: "AI_SUMMARIZE",
            config: JSON.stringify({ model: "gemini-1.5-flash", textToSummarize: "{{input}}", maxSentences: 4 }, null, 2),
          },
        },
        {
          id: "node-sheets",
          position: { x: 640, y: 150 },
          type: "automation",
          data: {
            label: "Archive to Sheets",
            type: "GOOGLE_SHEETS",
            config: JSON.stringify(
              {
                spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",
                webhookUrl: "https://script.google.com/macros/s/YOUR_MACRO/exec",
                rowValues: "{{timestamp}}, Executive Sync, {{input.summary}}",
              },
              null,
              2
            ),
          },
        },
        {
          id: "node-email",
          position: { x: 920, y: 150 },
          type: "automation",
          data: {
            label: "Executive Email",
            type: "EMAIL",
            config: JSON.stringify({ to: "executives@company.com", subject: "Executive Sync Summary", template: "meeting-digest" }, null, 2),
          },
        },
      ],
      edges: [
        { id: "e1", source: "start", target: "node-ai-summarize", animated: true },
        { id: "e2", source: "node-ai-summarize", target: "node-sheets", animated: true },
        { id: "e3", source: "node-sheets", target: "node-email", animated: true },
      ],
    },
  },
  {
    key: "github-cicd-escalation",
    title: "GitHub CI/CD Failure Escalation to Discord & Telegram",
    category: "DevOps & Engineering",
    description: "Catch broken build webhooks from GitHub Actions, inspect failure statuses, and broadcast immediate high-priority alerts to Discord and Telegram.",
    difficulty: "Intermediate",
    estimatedMinutes: 3,
    icon: <GithubOutlined />,
    color: "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
    integrations: ["Webhook", "Condition", "Discord", "Telegram"],
    stepLabels: ["GitHub Hook", "Check Failure", "Discord Dev Alert", "Telegram On-Call Ping"],
    steps: [
      {
        order: 1,
        name: "GitHub Action Webhook",
        type: "WEBHOOK",
        description: "Catches workflow_run events sent by GitHub repositories.",
        sampleConfig: { method: "POST" },
      },
      {
        order: 2,
        name: "Check Build Failure",
        type: "CONDITION",
        description: "Filters payload ensuring only failed builds trigger incident alarms.",
        sampleConfig: { path: "conclusion", equals: "failure" },
      },
      {
        order: 3,
        name: "Discord Dev Alert",
        type: "DISCORD",
        description: "Pings engineers on Discord with commit hash and broken branch details.",
        sampleConfig: { channel: "#ci-alerts", username: "DevOps Sentinel" },
      },
      {
        order: 4,
        name: "Telegram On-Call Ping",
        type: "TELEGRAM",
        description: "Direct urgent push notification to on-call infrastructure lead.",
        sampleConfig: { chatId: "-100123456789", text: "🚨 Build Failure in main branch!" },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 80, y: 160 },
          type: "automation",
          data: { label: "GitHub Webhook", type: "WEBHOOK", config: JSON.stringify({ method: "POST" }, null, 2) },
        },
        {
          id: "node-cond",
          position: { x: 360, y: 160 },
          type: "automation",
          data: { label: "Check Build Failure", type: "CONDITION", config: JSON.stringify({ path: "conclusion", equals: "failure" }, null, 2) },
        },
        {
          id: "node-discord",
          position: { x: 640, y: 80 },
          type: "automation",
          data: {
            label: "Discord Dev Alert",
            type: "DISCORD",
            config: JSON.stringify(
              {
                webhookUrl: "https://discord.com/api/webhooks/YOUR/WEBHOOK",
                username: "DevOps Sentinel",
                content: "🚨 *Build Failure* in repository `{{input.repository.name}}` on branch `{{input.workflow_run.head_branch}}`!",
              },
              null,
              2
            ),
          },
        },
        {
          id: "node-telegram",
          position: { x: 640, y: 240 },
          type: "automation",
          data: {
            label: "Telegram On-Call Ping",
            type: "TELEGRAM",
            config: JSON.stringify(
              {
                botToken: "123456:YOUR-TELEGRAM-BOT-TOKEN",
                chatId: "-100123456789",
                text: "🚨 URGENT: CI Pipeline Failed for {{input.repository.name}} [{{input.workflow_run.head_sha}}]",
              },
              null,
              2
            ),
          },
        },
      ],
      edges: [
        { id: "e1", source: "start", target: "node-cond", animated: true },
        { id: "e2", source: "node-cond", target: "node-discord", animated: true },
        { id: "e3", source: "node-cond", target: "node-telegram", animated: true },
      ],
    },
  },
  {
    key: "lead-qualifier-outreach",
    title: "Inbound Lead Qualifier & AI Outreach Drafter",
    category: "Sales & Marketing",
    description: "Extract budget & decision-maker data from form submissions, draft customized 1-to-1 sales replies with AI, and post to Slack.",
    difficulty: "Intermediate",
    estimatedMinutes: 3,
    icon: <RocketOutlined />,
    color: "linear-gradient(135deg, #d97706 0%, #f59e0b 100%)",
    integrations: ["Webhook", "Gemini AI", "Slack"],
    stepLabels: ["Form Submission", "AI Lead Parser", "AI Outreach Drafter", "Sales Slack Post"],
    steps: [
      {
        order: 1,
        name: "Form Submission Hook",
        type: "WEBHOOK",
        description: "Captures new website demo or contact submissions in real time.",
        sampleConfig: { method: "POST" },
      },
      {
        order: 2,
        name: "AI Lead Parser",
        type: "AI_EXTRACT",
        description: "Pulls structured data: prospect name, company size, annual budget, and purchase timeline.",
        sampleConfig: { model: "gemini-1.5-flash", fieldsToExtract: "name, company, email, budget, intent" },
      },
      {
        order: 3,
        name: "AI Outreach Drafter",
        type: "AI_PROMPT",
        description: "Generates tailored, high-converting outreach email ready for sales reps to copy-paste.",
        sampleConfig: { model: "gemini-1.5-flash", prompt: "Draft personalized email for {{input.name}} at {{input.company}}" },
      },
      {
        order: 4,
        name: "Sales Slack Post",
        type: "SLACK",
        description: "Notifies account executives with lead dossier and drafted email.",
        sampleConfig: { channel: "#sales-hot-leads" },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 80, y: 150 },
          type: "automation",
          data: { label: "Form Ingestion", type: "WEBHOOK", config: JSON.stringify({ method: "POST" }, null, 2) },
        },
        {
          id: "node-ai-lead",
          position: { x: 360, y: 150 },
          type: "automation",
          data: {
            label: "AI Lead Parser",
            type: "AI_EXTRACT",
            config: JSON.stringify({ model: "gemini-1.5-flash", text: "{{input}}", fieldsToExtract: "name, company, budget, timeline, intent" }, null, 2),
          },
        },
        {
          id: "node-ai-draft",
          position: { x: 640, y: 150 },
          type: "automation",
          data: {
            label: "AI Outreach Drafter",
            type: "AI_PROMPT",
            config: JSON.stringify(
              {
                model: "gemini-1.5-flash",
                prompt: "Draft an engaging, personalized 3-sentence outreach email to {{input.name}} at {{input.company}} addressing their need: {{input.intent}}",
                systemInstruction: "You are an elite enterprise B2B sales development representative.",
              },
              null,
              2
            ),
          },
        },
        {
          id: "node-slack-lead",
          position: { x: 920, y: 150 },
          type: "automation",
          data: {
            label: "Sales Pipeline Alert",
            type: "SLACK",
            config: JSON.stringify(
              {
                webhookUrl: "https://hooks.slack.com/services/YOUR/WEBHOOK",
                channel: "#sales-hot-leads",
                message: "🔥 *Hot Inbound Lead: {{input.company}}*\n\n*Contact:* {{input.name}} ({{input.email}})\n*Budget:* {{input.budget}}\n*Drafted Outreach:*\n{{input.response}}",
              },
              null,
              2
            ),
          },
        },
      ],
      edges: [
        { id: "e1", source: "start", target: "node-ai-lead", animated: true },
        { id: "e2", source: "node-ai-lead", target: "node-ai-draft", animated: true },
        { id: "e3", source: "node-ai-draft", target: "node-slack-lead", animated: true },
      ],
    },
  },
  {
    key: "uptime-health-sentinel",
    title: "Scheduled Server Uptime & Health Sentinel",
    category: "Platform Ops",
    description: "Periodically poll core service endpoints every 15 minutes. If latency degrades or health fails, broadcast critical outage embeds to Discord.",
    difficulty: "Beginner",
    estimatedMinutes: 2,
    icon: <ClockCircleOutlined />,
    color: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)",
    integrations: ["Cron", "HTTP", "Condition", "Discord"],
    stepLabels: ["15m Heartbeat", "Probe /health", "Verify Status UP", "Discord SRE Alert"],
    steps: [
      {
        order: 1,
        name: "Heartbeat Cron Trigger",
        type: "CRON_TRIGGER",
        description: "Executes every 15 minutes automatically on the workflow schedule.",
        sampleConfig: { cronExpression: "0 */15 * * * ?" },
      },
      {
        order: 2,
        name: "Probe API /health",
        type: "HTTP",
        description: "Performs HTTP GET probe checking server health metrics and response latency.",
        sampleConfig: { url: "https://api.yourdomain.com/health", method: "GET" },
      },
      {
        order: 3,
        name: "Verify Status UP",
        type: "CONDITION",
        description: "Verifies whether status code is 200 and body status is 'UP'.",
        sampleConfig: { path: "status", equals: "UP" },
      },
      {
        order: 4,
        name: "Discord SRE Alert",
        type: "DISCORD",
        description: "Fires Discord ping to on-call site reliability engineers.",
        sampleConfig: { channel: "#ops-alerts", username: "Uptime Sentinel" },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 80, y: 150 },
          type: "automation",
          data: { label: "15m Heartbeat Cron", type: "CRON_TRIGGER", config: JSON.stringify({ cronExpression: "0 */15 * * * ?" }, null, 2) },
        },
        {
          id: "node-ping",
          position: { x: 360, y: 150 },
          type: "automation",
          data: { label: "Probe API /health", type: "HTTP", config: JSON.stringify({ url: "https://api.yourdomain.com/health", method: "GET" }, null, 2) },
        },
        {
          id: "node-cond-up",
          position: { x: 640, y: 150 },
          type: "automation",
          data: { label: "Verify Status UP", type: "CONDITION", config: JSON.stringify({ path: "status", equals: "UP" }, null, 2) },
        },
        {
          id: "node-discord-alert",
          position: { x: 920, y: 150 },
          type: "automation",
          data: {
            label: "Discord SRE Alert",
            type: "DISCORD",
            config: JSON.stringify(
              {
                webhookUrl: "https://discord.com/api/webhooks/YOUR/WEBHOOK",
                username: "Uptime Sentinel",
                content: "🚨 *OUTAGE WARNING:* Primary API probe failed or responded with unhealthy status!",
              },
              null,
              2
            ),
          },
        },
      ],
      edges: [
        { id: "e1", source: "start", target: "node-ping", animated: true },
        { id: "e2", source: "node-ping", target: "node-cond-up", animated: true },
        { id: "e3", source: "node-cond-up", target: "node-discord-alert", animated: true },
      ],
    },
  },
  {
    key: "ecommerce-daily-sync",
    title: "Daily E-Commerce Order Aggregator & Sheets Sync",
    category: "Data & Analytics",
    description: "Fetch daily sales and refund transactions every night at 8 PM, aggregate revenue with custom transform logic, and archive to Google Sheets.",
    difficulty: "Intermediate",
    estimatedMinutes: 4,
    icon: <DatabaseOutlined />,
    color: "linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)",
    integrations: ["Cron", "HTTP", "Transform", "Google Sheets"],
    stepLabels: ["8 PM Cron", "Fetch Orders API", "Transform & Aggregate", "Google Sheets Sync"],
    steps: [
      {
        order: 1,
        name: "Daily 8 PM Trigger",
        type: "CRON_TRIGGER",
        description: "Executes once per day at 8:00 PM system time.",
        sampleConfig: { cronExpression: "0 0 20 * * ?" },
      },
      {
        order: 2,
        name: "Fetch Orders API",
        type: "HTTP",
        description: "Pulls JSON order data from Shopify, Stripe, or WooCommerce APIs.",
        sampleConfig: { url: "https://api.mystore.com/v1/orders/daily", method: "GET" },
      },
      {
        order: 3,
        name: "Aggregate Financials",
        type: "TRANSFORM",
        description: "Computes total net volume, average order value, and top item category.",
        sampleConfig: { expression: "totalGross = sum(orders.amount)" },
      },
      {
        order: 4,
        name: "Google Sheets Append",
        type: "GOOGLE_SHEETS",
        description: "Inserts a structured row into the master accounting spreadsheet.",
        sampleConfig: { spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms" },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 80, y: 150 },
          type: "automation",
          data: { label: "Daily 8 PM Cron", type: "CRON_TRIGGER", config: JSON.stringify({ cronExpression: "0 0 20 * * ?" }, null, 2) },
        },
        {
          id: "node-fetch-orders",
          position: { x: 360, y: 150 },
          type: "automation",
          data: { label: "Fetch Orders API", type: "HTTP", config: JSON.stringify({ url: "https://api.mystore.com/v1/orders/daily", method: "GET" }, null, 2) },
        },
        {
          id: "node-transform-rev",
          position: { x: 640, y: 150 },
          type: "automation",
          data: { label: "Aggregate Financials", type: "TRANSFORM", config: JSON.stringify({ expression: "totalGross = sum(orders.amount)" }, null, 2) },
        },
        {
          id: "node-sheets-append",
          position: { x: 920, y: 150 },
          type: "automation",
          data: {
            label: "Google Sheets Append",
            type: "GOOGLE_SHEETS",
            config: JSON.stringify(
              {
                spreadsheetId: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",
                webhookUrl: "https://script.google.com/macros/s/YOUR_MACRO/exec",
                rowValues: "{{today}}, E-Commerce, ${{input.totalGross}}, {{input.orderCount}}",
              },
              null,
              2
            ),
          },
        },
      ],
      edges: [
        { id: "e1", source: "start", target: "node-fetch-orders", animated: true },
        { id: "e2", source: "node-fetch-orders", target: "node-transform-rev", animated: true },
        { id: "e3", source: "node-transform-rev", target: "node-sheets-append", animated: true },
      ],
    },
  },
  {
    key: "github-star-telegram",
    title: "GitHub Star & Community Telegram Broadcaster",
    category: "Community & Growth",
    description: "Receive real-time GitHub repository star and fork webhooks, and instantly broadcast celebration announcements to your community Telegram group.",
    difficulty: "Beginner",
    estimatedMinutes: 1,
    icon: <SendOutlined />,
    color: "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)",
    integrations: ["Webhook", "Telegram"],
    stepLabels: ["GitHub Star Hook", "Telegram Community Broadcast"],
    steps: [
      {
        order: 1,
        name: "GitHub Webhook",
        type: "WEBHOOK",
        description: "Listens for watch/star webhook payloads from GitHub repository.",
        sampleConfig: { method: "POST" },
      },
      {
        order: 2,
        name: "Telegram Broadcaster",
        type: "TELEGRAM",
        description: "Sends celebration message with username, repository, and current stargazers count.",
        sampleConfig: { chatId: "@my_community_channel", text: "⭐ New Star from @{{input.sender.login}}!" },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 120, y: 150 },
          type: "automation",
          data: { label: "GitHub Star Webhook", type: "WEBHOOK", config: JSON.stringify({ method: "POST" }, null, 2) },
        },
        {
          id: "node-telegram-broadcast",
          position: { x: 480, y: 150 },
          type: "automation",
          data: {
            label: "Telegram Announcement",
            type: "TELEGRAM",
            config: JSON.stringify(
              {
                botToken: "123456:YOUR-TELEGRAM-BOT-TOKEN",
                chatId: "-100123456789",
                text: "⭐ *New Star on GitHub!*\n\nThanks to *@{{input.sender.login}}* for starring *{{input.repository.full_name}}*! Total stars: {{input.repository.stargazers_count}} ⭐",
              },
              null,
              2
            ),
          },
        },
      ],
      edges: [
        { id: "e1", source: "start", target: "node-telegram-broadcast", animated: true },
      ],
    },
  },
  {
    key: "enterprise-invoice-approver",
    title: "Enterprise Human-in-the-Loop Invoice Approver",
    category: "Finance & Ops",
    description: "Extract metadata from invoices using Gemini AI, pause execution for manager sign-off via approval portal, and notify Accounts Payable in Slack.",
    difficulty: "Advanced",
    estimatedMinutes: 4,
    icon: <SafetyCertificateOutlined />,
    color: "linear-gradient(135deg, #7c2d12 0%, #c2410c 100%)",
    integrations: ["Webhook", "Gemini AI", "Approval", "Slack"],
    stepLabels: ["Invoice Ingest", "AI Metadata Extractor", "Manager Approval Gate", "Slack Payable Notify"],
    steps: [
      {
        order: 1,
        name: "Invoice Submission Webhook",
        type: "WEBHOOK",
        description: "Accepts vendor invoice submissions or accounting upload payloads.",
        sampleConfig: { method: "POST" },
      },
      {
        order: 2,
        name: "AI Invoice Extractor",
        type: "AI_EXTRACT",
        description: "Extracts invoice total, vendor tax ID, due date, line items, and department code.",
        sampleConfig: { model: "gemini-1.5-flash", fieldsToExtract: "vendorName, invoiceNumber, amount, dueDate, department" },
      },
      {
        order: 3,
        name: "Manager Approval Gate",
        type: "APPROVAL",
        description: "Pauses the automation and creates an interactive approval task for management review.",
        sampleConfig: { approver: "finance-lead", approverEmail: "finance-approvals@company.com" },
      },
      {
        order: 4,
        name: "Notify Accounts Payable",
        type: "SLACK",
        description: "Once approved, notifies disbursements team to issue payment.",
        sampleConfig: { channel: "#accounts-payable" },
      },
    ],
    definition: {
      nodes: [
        {
          id: "start",
          position: { x: 80, y: 150 },
          type: "automation",
          data: { label: "Invoice Webhook", type: "WEBHOOK", config: JSON.stringify({ method: "POST" }, null, 2) },
        },
        {
          id: "node-ai-invoice",
          position: { x: 360, y: 150 },
          type: "automation",
          data: {
            label: "AI Invoice Extractor",
            type: "AI_EXTRACT",
            config: JSON.stringify(
              {
                model: "gemini-1.5-flash",
                text: "{{input}}",
                fieldsToExtract: "vendorName, invoiceNumber, amount, dueDate, department",
              },
              null,
              2
            ),
          },
        },
        {
          id: "node-approval",
          position: { x: 640, y: 150 },
          type: "automation",
          data: {
            label: "Manager Approval Gate",
            type: "APPROVAL",
            config: JSON.stringify({ approver: "finance-lead", approverEmail: "finance@company.com" }, null, 2),
          },
        },
        {
          id: "node-slack-payable",
          position: { x: 920, y: 150 },
          type: "automation",
          data: {
            label: "Slack AP Notification",
            type: "SLACK",
            config: JSON.stringify(
              {
                webhookUrl: "https://hooks.slack.com/services/YOUR/WEBHOOK",
                channel: "#accounts-payable",
                message: "✅ *Invoice Approved for Payment*\n\n*Vendor:* {{input.vendorName}}\n*Invoice #:* {{input.invoiceNumber}}\n*Amount:* ${{input.amount}}\n*Authorized By:* Management",
              },
              null,
              2
            ),
          },
        },
      ],
      edges: [
        { id: "e1", source: "start", target: "node-ai-invoice", animated: true },
        { id: "e2", source: "node-ai-invoice", target: "node-approval", animated: true },
        { id: "e3", source: "node-approval", target: "node-slack-payable", animated: true },
      ],
    },
  },
];

export default function TemplateGallery() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [createWorkflow] = useCreateWorkflowMutation();
  const [installingKey, setInstallingKey] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");

  const [previewTemplate, setPreviewTemplate] = useState<AutomationTemplate | null>(null);
  const [customWorkflowName, setCustomWorkflowName] = useState("");

  const categories = useMemo(() => {
    const list = Array.from(new Set(TEMPLATES_DATA.map((t) => t.category)));
    return ["All", ...list];
  }, []);

  const filteredTemplates = useMemo(() => {
    return TEMPLATES_DATA.filter((item) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.integrations.some((i) => i.toLowerCase().includes(searchQuery.toLowerCase())) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
      const matchesDifficulty = selectedDifficulty === "All" || item.difficulty === selectedDifficulty;

      return matchesSearch && matchesCategory && matchesDifficulty;
    });
  }, [searchQuery, selectedCategory, selectedDifficulty]);

  const handleOpenPreview = (template: AutomationTemplate) => {
    setPreviewTemplate(template);
    setCustomWorkflowName(template.title);
  };

  const handleUseTemplate = async (template: AutomationTemplate, customName?: string) => {
    setInstallingKey(template.key);
    try {
      const payload: WorkflowFormValues = {
        name: customName?.trim() || template.title,
        description: template.description,
        status: "DRAFT",
        definition: JSON.stringify(template.definition, null, 2),
      };
      const response = await createWorkflow(payload).unwrap();
      message.success(`Template cloned as "${payload.name}"!`);
      if (previewTemplate) {
        setPreviewTemplate(null);
      }
      navigate(`/workflows/${response.data.id}/edit`);
    } catch {
      message.error("Template could not be installed. Please ensure you are logged in.");
    } finally {
      setInstallingKey(null);
    }
  };

  return (
    <div>
      {/* Hero Header */}
      <div className="template-hero">
        <div className="template-hero-badge">
          <RocketOutlined /> Ready-to-Run Blueprints
        </div>
        <Typography.Title level={1} className="template-hero-title">
          Pre-built Automation Templates
        </Typography.Title>
        <Typography.Paragraph className="template-hero-subtitle">
          Jumpstart your automations with production blueprints. Each template comes configured with AI nodes,
          app connectors, and sequential logic. Click any template to clone and start customizing immediately.
        </Typography.Paragraph>
        <Space size={14} wrap>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            style={{ borderRadius: 10, background: "#4f46e5" }}
            onClick={() => navigate("/workflows/new")}
          >
            Create Blank Workflow
          </Button>
          <Button
            size="large"
            icon={<PlayCircleOutlined />}
            className="template-hero-secondary-btn"
            style={{ borderRadius: 10 }}
            onClick={() => navigate(ROUTES.workflows)}
          >
            My Workflows
          </Button>
        </Space>
      </div>

      {/* Filter and Search Bar */}
      <Card style={{ marginBottom: 24, borderRadius: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={10} lg={8}>
            <Input
              size="large"
              placeholder="Search templates by name, tool, or keyword..."
              prefix={<SearchOutlined style={{ color: "#94a3b8" }} />}
              allowClear
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </Col>
          <Col xs={24} md={14} lg={16}>
            <Space wrap size={10} style={{ width: "100%", justifyContent: "flex-end" }}>
              <Space wrap size={6}>
                {categories.map((cat) => (
                  <Button
                    key={cat}
                    size="middle"
                    type={selectedCategory === cat ? "primary" : "default"}
                    style={{ borderRadius: 20 }}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </Button>
                ))}
              </Space>
              <Select
                size="middle"
                value={selectedDifficulty}
                onChange={setSelectedDifficulty}
                style={{ width: 150 }}
                options={[
                  { label: "All Levels", value: "All" },
                  { label: "Beginner", value: "Beginner" },
                  { label: "Intermediate", value: "Intermediate" },
                  { label: "Advanced", value: "Advanced" },
                ]}
              />
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <Empty
          style={{ padding: "60px 0" }}
          description={
            <Typography.Text type="secondary">
              No automation templates match your search criteria.
            </Typography.Text>
          }
        >
          <Button onClick={() => { setSearchQuery(""); setSelectedCategory("All"); setSelectedDifficulty("All"); }}>
            Clear Filters
          </Button>
        </Empty>
      ) : (
        <Row gutter={[20, 20]}>
          {filteredTemplates.map((template) => (
            <Col xs={24} md={12} xl={8} key={template.key}>
              <Card
                className="template-card-modern"
                hoverable
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest("button")) return;
                  handleOpenPreview(template);
                }}
              >
                <div className="template-card-header">
                  <div className="template-card-icon" style={{ background: template.color }}>
                    {template.icon}
                  </div>
                  <Space size={6}>
                    <Tag
                      color={
                        template.difficulty === "Beginner"
                          ? "green"
                          : template.difficulty === "Intermediate"
                          ? "blue"
                          : "purple"
                      }
                      style={{ borderRadius: 12, margin: 0 }}
                    >
                      {template.difficulty}
                    </Tag>
                    <Tag className="template-time-tag" style={{ borderRadius: 12, margin: 0 }}>
                      ~{template.estimatedMinutes}m setup
                    </Tag>
                  </Space>
                </div>

                <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase" }}>
                  {template.category}
                </Typography.Text>
                <Typography.Title level={4} className="template-card-title">
                  {template.title}
                </Typography.Title>
                <Typography.Paragraph className="template-card-desc">
                  {template.description}
                </Typography.Paragraph>

                {/* Pipeline visual badges */}
                <div className="template-pipeline-badge-list">
                  {template.stepLabels.map((label, idx) => (
                    <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Tag color="cyan" style={{ borderRadius: 8, margin: 0, fontSize: 11 }}>
                        {label}
                      </Tag>
                      {idx < template.stepLabels.length - 1 && <RightOutlined className="template-step-arrow" />}
                    </span>
                  ))}
                </div>

                <Divider style={{ margin: "12px 0" }} />

                <Space style={{ marginTop: "auto", width: "100%", justifyContent: "space-between" }}>
                  <Button
                    icon={<EyeOutlined />}
                    onClick={() => handleOpenPreview(template)}
                  >
                    Preview
                  </Button>
                  <Button
                    type="primary"
                    loading={installingKey === template.key}
                    icon={<RocketOutlined />}
                    style={{ background: "#4f46e5" }}
                    onClick={() => handleUseTemplate(template)}
                  >
                    Use Template
                  </Button>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {/* Interactive Blueprint Preview Modal */}
      {previewTemplate && (
        <Modal
          open={!!previewTemplate}
          title={
            <Space align="center">
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: previewTemplate.color,
                  color: "#fff",
                  fontSize: 16,
                }}
              >
                {previewTemplate.icon}
              </span>
              <span>{previewTemplate.title}</span>
            </Space>
          }
          width={760}
          onCancel={() => setPreviewTemplate(null)}
          footer={[
            <Button key="cancel" onClick={() => setPreviewTemplate(null)}>
              Cancel
            </Button>,
            <Button
              key="use"
              type="primary"
              loading={Boolean(installingKey)}
              icon={<RocketOutlined />}
              style={{ background: "#4f46e5" }}
              onClick={() => handleUseTemplate(previewTemplate, customWorkflowName)}
            >
              Clone & Open in Designer
            </Button>,
          ]}
        >
          <div style={{ marginTop: 12 }}>
            <Typography.Paragraph type="secondary" style={{ fontSize: 14 }}>
              {previewTemplate.description}
            </Typography.Paragraph>

            <Space wrap style={{ marginBottom: 16 }}>
              <Tag color="blue">{previewTemplate.category}</Tag>
              <Tag
                color={
                  previewTemplate.difficulty === "Beginner"
                    ? "green"
                    : previewTemplate.difficulty === "Intermediate"
                    ? "blue"
                    : "purple"
                }
              >
                {previewTemplate.difficulty}
              </Tag>
              <Tag>Setup time: ~{previewTemplate.estimatedMinutes} mins</Tag>
              {previewTemplate.integrations.map((tool) => (
                <Tag key={tool} color="geekblue">
                  {tool}
                </Tag>
              ))}
            </Space>

            <Divider style={{ margin: "16px 0" }}>Pipeline Execution Steps</Divider>

            <div>
              {previewTemplate.steps.map((step) => (
                <div key={step.order} className="template-pipeline-step-item">
                  <div className="template-pipeline-step-num">{step.order}</div>
                  <div style={{ flexGrow: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <Typography.Text strong style={{ fontSize: 15 }}>
                        {step.name}
                      </Typography.Text>
                      <Tag color="cyan" style={{ borderRadius: 6, fontSize: 11 }}>
                        {step.type}
                      </Tag>
                    </div>
                    <Typography.Text type="secondary" style={{ fontSize: 13, display: "block", marginBottom: 6 }}>
                      {step.description}
                    </Typography.Text>
                    <details style={{ fontSize: 12, color: "#64748b", cursor: "pointer" }}>
                      <summary style={{ outline: "none" }}>View pre-configured parameters</summary>
                      <pre className="json-code-box" style={{ marginTop: 6, marginBottom: 0, maxHeight: 120 }}>
                        {JSON.stringify(step.sampleConfig, null, 2)}
                      </pre>
                    </details>
                  </div>
                </div>
              ))}
            </div>

            <Divider style={{ margin: "20px 0 16px" }}>Workflow Settings</Divider>

            <div>
              <Typography.Text strong style={{ display: "block", marginBottom: 6 }}>
                New Workflow Name
              </Typography.Text>
              <Input
                size="large"
                value={customWorkflowName}
                onChange={(e) => setCustomWorkflowName(e.target.value)}
                placeholder="Name your new workflow"
              />
              <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 4, display: "block" }}>
                This template will be cloned into your active organization workspace as a draft.
              </Typography.Text>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
