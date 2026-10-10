# ⚡ Unified Automation

> **Next-Generation Self-Hosted Workflow Automation & AI Orchestration Platform**
> 
> 📖 **[Read the Full In-Depth Architecture & Technical Documentation ➔](DOCUMENTATION.md)**

Unified Automation is a modern, enterprise-ready workflow automation platform designed to create, schedule, debug, and execute complex business logic and AI agents from an intuitive visual interface.

![Unified Automation](https://img.shields.io/badge/Java-17-orange.svg)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.2.5-brightgreen.svg)
![React](https://img.shields.io/badge/React-18-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)
![MongoDB](https://img.shields.io/badge/Database-MongoDB%20Atlas-green.svg)
![Docker](https://img.shields.io/badge/Deployment-Docker%20Compose-2496ED.svg)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

---

## 🌟 Key Capabilities

### 1. 🤖 AI & LLM Autonomous Nodes
- **`AI_PROMPT`**: Direct autonomous prompt execution powered by Google Gemini 1.5 Flash with custom system instructions, variable injection (`{{input}}`), and temperature controls.
- **`AI_SUMMARIZE`**: Automatic executive summarization of meetings, documents, and customer tickets into concise, actionable bullet points.
- **`AI_EXTRACT`**: Structured JSON schema extraction pulling entities, dates, sentiment, and categories directly out of unstructured text.
- Fallback simulation engine ensures workflows remain testable even in offline or dry-run environments.

### 2. 🔌 Pre-built App Connectors & Integrations
- **Slack**: Channel notifications and alerts with dynamic templating.
- **Discord**: Webhook broadcasts, rich formatting, and engineering alert embeds.
- **Telegram**: Bot notifications, community updates, and on-call engineer pings.
- **GitHub**: Automatic issue creation and CI/CD event webhooks.
- **Google Sheets**: Append real-time financial, lead, and report records into cloud spreadsheets.

### 3. ⏯️ Visual Execution Replay & Step-by-Step Debugger
- **Interactive ReactFlow Canvas**: Pulsating visual halos displaying real-time execution states (`Running`, `Success`, `Paused`, `Failed`).
- **Media Playback Controller**: Full playback toolbar with `Play`, `Pause`, `Step Next`, `Step Previous`, `Reset`, and speed multipliers (`1x`, `2x`, `5x`).
- **Timeline Scrubber**: Scrub backwards and forwards through any past execution run.
- **Payload Debugger**: Inject custom JSON payloads into workflows directly from the canvas modal.
- **Inspector Drawer**: Click any node to inspect formatted input/output JSON and error traces with one-click copy.

### 4. 👥 Multi-Tenant RBAC & Admin Verification Workflow
- **Strict Tenant Isolation**: Organization-scoped workflows, credentials, tasks, and audit logs.
- **Two-Tier Role Hierarchy**:
  - `Admin` (`ROLE_ADMIN`): Full workspace & platform management, user verification (Yes/No toggle), and system configuration.
  - `User` (`ROLE_USER`): Standard user access to create workflows, execute tasks, view logs, and run automations.
- **Admin User Verification**: Admins review registered users in `/users` and can verify them with a 1-click `Yes (Verify)` button. Verified users display a `✓ Verified` badge on their profile.
- **Tokenized Invitations**: Invite team members via email links (`/register?invite=token`) with automatic organization binding.

### 5. 🚀 Production Blueprint Templates Gallery
- **8 Pre-built Blueprints** with 1-click instantiation:
  1. *AI Support Ticket Triager & Slack Alert* (`Customer Support`)
  2. *Smart Meeting Summarizer & Google Sheets Sync* (`AI & Intelligence`)
  3. *GitHub CI/CD Failure Escalation to Discord & Telegram* (`DevOps`)
  4. *Inbound Lead Qualifier & AI Outreach Drafter* (`Sales & Marketing`)
  5. *Scheduled Server Uptime & Health Sentinel* (`Platform Ops`)
  6. *Daily E-Commerce Revenue & Sheets Sync* (`Data & Analytics`)
  7. *GitHub Star & Community Telegram Broadcaster* (`Community & Growth`)
  8. *Enterprise Human-in-the-Loop Invoice Approver* (`Finance & Ops`)
- Filter by category, search by tool keywords, preview sequential pipeline steps, and clone directly into your active workspace.

### 6. ⚡ Inbound Webhook Simulator & Developer Playground
- **Public Webhook Gateway**: Inbound webhook triggers (`/api/hooks/{token}`) with HMAC-SHA256 signature verification.
- **Developer Studio (`/developer`)**:
  - Real-time HMAC-SHA256 signature generator (`X-UA-Signature`, `X-UA-Timestamp`).
  - Pre-configured payload presets (Tickets, GitHub PRs, Stripe Orders, Uptime Probes).
  - Security test modes: Valid HMAC, Corrupted Hash (Tamper detection), and Expired Timestamp (Replay attack prevention).
  - Instant cURL, Node.js, and Python code generation.
  - Live WebSocket execution event stream.

---

## 🏗️ Architecture & Technology Stack

| Layer | Technologies | Description |
| --- | --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Ant Design, ReactFlow | Fast SPA, interactive node designer, visual debugger, and dark-themed developer studio. |
| **Backend** | Java 17, Spring Boot 3.2.5, Spring Security, Quartz, STOMP WebSockets | High-throughput asynchronous orchestration engine, REST APIs, and event broadcasting. |
| **Database** | MongoDB Atlas / Spring Data MongoDB | Cloud document database storing workflows, execution logs, version histories, and secrets. |
| **Gateway & Proxy** | Nginx Reverse Proxy, Docker Compose | Container orchestration managing unified routing between frontend (`:5173`) and API (`:8080`). |

---

## 🚀 Quick Start with Docker

### 1. Clone the repository
```bash
git clone https://github.com/Abhinav9454/Unified-Automation.git
cd Unified-Automation/UNIFIED-AUTOMATION
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env` with your MongoDB connection string and secrets:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@your-cluster.mongodb.net/unified_automation?retryWrites=true&w=majority
JWT_SECRET=your-secure-random-jwt-secret-key-min-32-chars
GEMINI_API_KEY=your-gemini-api-key-optional
```

### 3. Launch with Docker Compose
```bash
docker compose up --build -d
```

### 4. Access the Application
- **Frontend Dashboard:** [http://localhost:5173](http://localhost:5173)
- **Backend REST API:** [http://localhost:8080/api](http://localhost:8080/api)
- **Swagger OpenAPI Docs:** [http://localhost:8080/api/swagger-ui.html](http://localhost:8080/api/swagger-ui.html)
- **Health Check:** [http://localhost:8080/api/actuator/health](http://localhost:8080/api/actuator/health)

---

## 🔑 Initial Administrator Credentials

The default administrator credentials are configured securely via environment variables in your `.env` file rather than being stored in public documentation:

- `ADMIN_DEFAULT_USERNAME` (Configured in `.env`)
- `ADMIN_DEFAULT_PASSWORD` (Configured in `.env`)
- `ADMIN_DEFAULT_EMAIL` (Configured in `.env`)

> *Note: Check your local `.env` file to view or change your active admin credentials.*

---

## 💻 Local Development Setup (Without Docker)

### Backend (Spring Boot)
Requirements: **Java 17**, **Maven 3.9+**
```bash
cd UNIFIED-AUTOMATION/backend
mvn clean spring-boot:run
```

### Frontend (React + Vite)
Requirements: **Node.js 20+**, **npm 10+**
```bash
cd UNIFIED-AUTOMATION/frontend
npm install
npm run dev
```

---

## 📁 Repository Structure

```text
Unified-Automation/
├── UNIFIED-AUTOMATION/
│   ├── backend/                      # Spring Boot 3.2 Java application
│   │   ├── src/main/java/            # Controllers, Services, Entities, Repositories
│   │   ├── src/main/resources/       # application.properties & MongoDB configs
│   │   ├── Dockerfile                # Multi-stage Java container build
│   │   └── pom.xml                   # Maven dependencies and build plugins
│   ├── frontend/                     # React 18 TypeScript application
│   │   ├── src/pages/                # Workflows, Developer, Templates, Security, Admin
│   │   ├── src/components/           # Reusable UI widgets & ReactFlow custom nodes
│   │   ├── src/services/             # Redux Toolkit Query API endpoints
│   │   ├── Dockerfile                # Nginx production build
│   │   └── nginx.conf                # Reverse proxy config for API routing
│   ├── docker-compose.yml            # Multi-service composition file
│   └── .env.example                  # Environment configuration template
└── README.md                         # Project documentation
```

---

## 🛡️ Security & Best Practices
- **HMAC-SHA256 Webhooks**: Inbound webhooks require cryptographically signed headers (`X-UA-Signature`, `X-UA-Timestamp`) preventing tampering and replay attacks.
- **AES-GCM Credential Encryption**: External API keys and secrets stored in credentials vault are encrypted at rest.
- **Auditing**: All authentication, role modification, workspace invite, and workflow changes are immutably logged with timestamp, actor, and client IP.

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
