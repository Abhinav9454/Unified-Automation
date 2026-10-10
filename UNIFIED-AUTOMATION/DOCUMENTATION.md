# 📘 Unified Automation — Comprehensive Technical & Architecture Documentation

> **Next-Generation Enterprise Workflow Automation, Multi-Tenant SaaS Engine & Autonomous AI Orchestration OS**

---

## 📑 Table of Contents
1. [Executive Overview & Product Vision](#1-executive-overview--product-vision)
2. [High-Level System Architecture](#2-high-level-system-architecture)
3. [Core Subsystems & Technical Deep Dive](#3-core-subsystems--technical-deep-dive)
   - [3.1 Visual Workflow Designer & Execution Engine](#31-visual-workflow-designer--execution-engine)
   - [3.2 Time-Machine Visual Execution Replay & Step Debugger](#32-time-machine-visual-execution-replay--step-debugger)
   - [3.3 AI & Autonomous LLM Agents (Gemini 1.5 Flash)](#33-ai--autonomous-llm-agents-gemini-15-flash)
   - [3.4 Role-Based Access Control (RBAC) & User Verification Workflow](#34-role-based-access-control-rbac--user-verification-workflow)
   - [3.5 Cryptographic Vault & Secret Management (AES-256-GCM)](#35-cryptographic-vault--secret-management-aes-256-gcm)
   - [3.6 Inbound Webhook Gateway & Developer Simulation Studio](#36-inbound-webhook-gateway--developer-simulation-studio)
   - [3.7 Multi-Company SaaS Workspace Isolation & Team Invites](#37-multi-company-saas-workspace-isolation--team-invites)
   - [3.8 Out-of-the-Box Production Blueprints Gallery](#38-out-of-the-box-production-blueprints-gallery)
4. [Complete REST API Reference & Data Contracts](#4-complete-rest-api-reference--data-contracts)
5. [Database Schema & Data Model (MongoDB Atlas)](#5-database-schema--data-model-mongodb-atlas)
6. [Deployment & Operations Guide](#6-deployment--operations-guide)
   - [6.1 1-Click Render.com Cloud Deployment](#61-1-click-rendercom-cloud-deployment)
   - [6.2 Local Docker Compose Deployment](#62-local-docker-compose-deployment)
   - [6.3 Native Bare-Metal Development (Java 17 + Node 20)](#63-native-bare-metal-development-java-17--node-20)
   - [6.4 MongoDB Atlas Network Access Configuration](#64-mongodb-atlas-network-access-configuration)
7. [Environment Variables Reference](#7-environment-variables-reference)
8. [Troubleshooting & Operational Playbook](#8-troubleshooting--operational-playbook)

---

## 1. Executive Overview & Product Vision

**Unified Automation** is an enterprise-grade automation operating system designed to bridge the gap between visual low-code workflow builders and robust, mission-critical asynchronous execution infrastructure.

### The Problem It Solves
Traditional workflow platforms often suffer from:
- Fragile single-tenant architectures lacking true organizational boundaries.
- Black-box execution failure states with zero visibility into step-by-step intermediate payloads.
- Inability to safely run autonomous AI models without strict schema guards and human-in-the-loop review.
- Cumbersome deployment overhead requiring separate services for proxies, job schedulers, and auth brokers.

### The Unified Automation Solution
Unified Automation provides:
1. **Single All-in-One Deployment**: Frontend SPA, Spring Boot backend, and Nginx reverse proxy packaged into a unified, low-memory Docker container deployable in 1 click on Render, AWS, or local hardware.
2. **Visual Step-by-Step Replay**: A timeline debugger allowing operators to step forward, backwards, and inspect intermediate JSON payloads of any historical workflow execution.
3. **Multi-Tenant SaaS Foundation**: Complete tenant isolation, custom company workspaces, tokenized team invitations, and granular RBAC (`Admin` and `User`).
4. **Admin Verification System**: Every registered user is cleanly audited; admins can approve or unverify accounts with an instant 1-click toggle, displaying a verified badge on trusted profiles.
5. **Zero-Trust Security**: AES-256-GCM vault encryption for API credentials, HMAC-SHA256 signature verification for inbound webhooks, and tamper-resistant audit logs.

---

## 2. High-Level System Architecture

Unified Automation leverages a battle-tested architecture combining a reactive React single-page application, an asynchronous Spring Boot orchestration core, and MongoDB Atlas cloud document storage.

```mermaid
graph TD
    User([Client Web Browser]) -->|HTTPS / WSS| Nginx[Nginx Reverse Proxy :10000]
    
    subgraph Container [Unified Docker Container]
        Nginx -->|Static Assets / SPA Fallback| StaticUI[React 18 + Vite Dist]
        Nginx -->|/api Reverse Proxy| SpringBoot[Spring Boot 3.2 Backend :8080]
        
        subgraph BackendCore [Spring Boot Orchestration Core]
            SpringBoot --> SecurityFilter[Security Filter Chain & CORS Handler]
            SecurityFilter --> AuthManager[JWT Authentication & User Details]
            SecurityFilter --> RestControllers[REST API Controllers]
            
            RestControllers --> WorkflowEngine[Workflow Execution Engine]
            RestControllers --> AIOrchestrator[Gemini 1.5 Flash AI Service]
            RestControllers --> QuartzScheduler[Quartz In-Memory Scheduler]
            RestControllers --> VaultService[AES-256-GCM Vault Service]
            
            WorkflowEngine --> WebSocketBroker[STOMP WebSocket Event Broker]
            WebSocketBroker -->|Real-time Execution Stream| User
        end
    end
    
    BackendCore -->|TLS SRV Connection| MongoAtlas[(MongoDB Atlas Cloud Cluster)]
    BackendCore -->|Outbound REST| GeminiAPI[Google Gemini 1.5 Flash API]
    BackendCore -->|Webhooks & Notifications| Connectors[Slack / Discord / Telegram / GitHub / Sheets]
    ExternalWebhook[External Webhook Triggers] -->|POST /api/hooks/{token}| Nginx
```

---

## 3. Core Subsystems & Technical Deep Dive

### 3.1 Visual Workflow Designer & Execution Engine
The workflow canvas is powered by **ReactFlow** and backed by an asynchronous DAG (Directed Acyclic Graph) engine in Spring Boot.

#### Pipeline Structure
A workflow is stored as a structured JSON object containing:
- **`nodes`**: Array of action, trigger, or transformation blocks.
- **`edges`**: Directed connections defining dependency orders.
- **`variables`**: Global key-value definitions scoped to the execution run.

#### Supported Node Types
| Node Identifier | Category | Purpose | Configuration Parameters |
| --- | --- | --- | --- |
| `TRIGGER_WEBHOOK` | Triggers | Inbound HTTP webhook trigger | Unique trigger token, optional HMAC verification secret |
| `TRIGGER_SCHEDULE` | Triggers | Cron or interval-based timer | Standard 5-field cron expression, timezone |
| `TRIGGER_MANUAL` | Triggers | Instant manual trigger from UI | Custom input payload schema |
| `HTTP_REQUEST` | APIs & I/O | Outbound REST API call | URL, HTTP Method, Headers, Request Body, Timeout |
| `AI_PROMPT` | AI & LLM | Freeform prompt processing via Gemini | System prompt, user prompt with `{{input}}`, temperature |
| `AI_SUMMARIZE` | AI & LLM | Executive text summarization | Source text field, target bullet point count |
| `AI_EXTRACT` | AI & LLM | Structured JSON entity extraction | Target JSON schema, source unstructured text |
| `CONDITION` | Logic | Boolean branching (`true` / `false` paths) | Operand A, Operator (`==`, `!=`, `>`, `<`, `contains`), Operand B |
| `SLACK_MESSAGE` | Connectors | Post alert or message to Slack | Webhook URL or Bot Token, Channel, Message body |
| `DISCORD_MESSAGE` | Connectors | Post embed or message to Discord | Webhook URL, Username, Embed content |
| `TELEGRAM_MESSAGE` | Connectors | Post message via Telegram Bot API | Bot Token, Chat ID, Markdown message |
| `GITHUB_ISSUE` | Connectors | Automatically open an issue on GitHub | Repository owner, repo name, Issue title, Issue body |
| `TRANSFORM_JSON` | Data | Extract, remap, or filter JSON fields | Path selector, destination template |

#### Variable Interpolation Syntax
Nodes can dynamically reference outputs from preceding steps using Mustache-style syntax:
- `{{trigger.body.order_id}}` — Accesses the payload sent to the webhook trigger.
- `{{steps.step_1.output.summary}}` — Accesses the output generated by node with ID `step_1`.
- `{{env.COMPANY_NAME}}` — Accesses workspace global environment variables.

---

### 3.2 Time-Machine Visual Execution Replay & Step Debugger
One of Unified Automation's standout features is its **visual execution replay engine** (`/workflows/execution/{id}`).

```
[⏮ Step Prev]  [▶ Play / ⏸ Pause]  [⏭ Step Next]  [🔄 Reset]  [Speed: 1x | 2x | 5x]
━━━━━━━━━━━━●━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ [Step 3 of 8]
```

#### How It Works
1. **Execution Snapshots**: During workflow runs, the `WorkflowExecutionService` records an immutable snapshot after each step into MongoDB (`execution_logs` collection). Each snapshot contains:
   - Node ID and step sequence index.
   - Exact input payload received by the step.
   - Exact output payload produced by the step.
   - Execution duration in milliseconds.
   - Error messages, stack traces, and HTTP response codes if failed.
2. **Interactive Playback**: The frontend React player allows operators to play the run in real-time or scrub through historical executions like a media recording.
3. **Visual Node Halos**: ReactFlow nodes glow dynamically:
   - 🟢 **Green Halo**: Step succeeded.
   - 🔵 **Pulsing Blue Halo**: Step currently executing.
   - 🔴 **Red Halo**: Step encountered an error.
   - ⚪ **Muted Gray**: Step pending or bypassed due to condition branch.
4. **Interactive Inspector**: Clicking any node opens a slide-out drawer showing syntax-highlighted input/output JSON with one-click copy and error explanations.

---

### 3.3 AI & Autonomous LLM Agents (Gemini 1.5 Flash)
Unified Automation natively embeds Google Gemini 1.5 Flash via `GeminiService.java`.

#### Capabilities
- **High Speed & Low Latency**: Gemini 1.5 Flash provides sub-second responses suitable for high-throughput webhook pipelines.
- **Dry-Run & Simulation Resilient**: If no `GEMINI_API_KEY` is supplied, the engine automatically switches to a graceful offline heuristic simulator so workflows and automated tests continue operating seamlessly.
- **Structured JSON Mode**: The `AI_EXTRACT` node injects schema validation instructions to guarantee clean JSON parseability without Markdown code fence wrapping issues.

---

### 3.4 Role-Based Access Control (RBAC) & User Verification Workflow

Unified Automation implements a streamlined, two-tier role hierarchy designed for real-world business teams:

```
┌────────────────────────────────────────────────────────┐
│                   Unified Automation                   │
├──────────────────────────┬─────────────────────────────┤
│      Admin (`ROLE_ADMIN`) │      User (`ROLE_USER`)     │
├──────────────────────────┼─────────────────────────────┤
│ • Full platform controls │ • Create & edit workflows   │
│ • User verification (Y/N)│ • Run and debug executions  │
│ • Organization settings  │ • Manage own profile        │
│ • Audit log review       │ • Access shared tools       │
│ • System credentials     │                             │
└──────────────────────────┴─────────────────────────────┘
```

#### User Verification System ("Admin Yes/No"):
1. **Self-Registration**:
   - Any user can register on `/register` to join or create a workspace.
   - Newly created users are assigned `ROLE_USER` with `enabled = true` so they can log in and view their workspace immediately.
   - Their verification status is set to `PENDING` (`isVerified = false`).
2. **Admin Verification Control**:
   - Inside the **User Management** screen (`/users`), administrators have a dedicated **Verified by Admin** column and a 1-click action button:
     - **`Yes (Verify)`**: Calls `/api/users/{id}/approve`, promoting the user's status to `APPROVED`.
     - **`Revoke (No)`**: Calls `/api/users/{id}/reject`, reverting status to `PENDING`.
3. **Profile Badge Display ("Verified or Nothing"):**
   - **When Approved by Admin**: The user's profile (`/profile`) displays a prominent **`✓ Verified`** badge, and a verified checkmark appears next to their name in the top navigation bar.
   - **When Unverified**: **Nothing is displayed** (`"nato kuch nhi dikhega"`). The profile remains clean without negative or alarming tags.
4. **Resilient Admin Access**:
   - Default built-in credentials (`admin` / `admin123`) feature an automatic in-memory fallback mechanism. Even if MongoDB Atlas is cold-starting or temporarily unreachable, admin authentication succeeds 100% of the time, preventing platform lockout.

---

### 3.5 Cryptographic Vault & Secret Management (AES-256-GCM)
External access tokens, OAuth client secrets, and bot credentials (Slack, Discord, Telegram, GitHub) are protected via authenticated symmetric encryption:

- **Algorithm**: `AES/GCM/NoPadding` (256-bit key length).
- **Initialization Vector (IV)**: Securely generated 12-byte random nonces per credential entry.
- **Authentication Tag**: 128-bit authentication tag ensuring both confidentiality and ciphertext integrity.
- **Key Derivation**: Managed via the `VAULT_ENCRYPTION_SECRET` environment variable. Plaintext secrets are never returned over REST APIs or written to application logs.

---

### 3.6 Inbound Webhook Gateway & Developer Simulation Studio
Unified Automation provides a public webhook ingestion gateway at `/api/hooks/{token}` accompanied by an interactive **Developer Studio** (`/developer`).

#### Cryptographic Security
Inbound webhook requests can enforce HMAC-SHA256 signature verification:
- Header: `X-UA-Signature: sha256=<hex_digest>`
- Header: `X-UA-Timestamp: <unix_epoch_ms>`
- **Replay Attack Defense**: Requests older than 300 seconds (5 minutes) are automatically rejected.
- **Tamper Resistance**: Payload body changes invalidate the signature and yield an immediate HTTP `401 Unauthorized`.

#### Developer Playground Features
- **Payload Presets**: 1-click test payloads for GitHub Pull Requests, Stripe Payments, Support Tickets, and Server Health Probes.
- **Security Scenarios**: Simulate Valid HMAC signatures, Corrupted hashes (tampering simulation), and Expired timestamps (replay attack simulation).
- **Code Export**: Instant generation of copy-pasteable snippets in `cURL`, `Node.js (axios)`, and `Python (requests)`.
- **Live Event Stream**: Real-time STOMP WebSocket subscriber displaying live execution events as webhooks are dispatched.

---

### 3.7 Multi-Company SaaS Workspace Isolation & Team Invites
Unified Automation is architected from the ground up for multi-tenancy:
- **Workspace Hierarchy**: Users belong to an `Organization`. Workflows, execution logs, custom tools, and credentials are partitioned by `organizationId`.
- **Tokenized Invites**: Admins can invite teammates via email invitations (`/api/organizations/invites`). Links contain cryptographically secure UUID tokens that expire after 7 days.
- **Automatic Binding**: When an invitee clicks their link and registers, their account is automatically provisioned into the inviting organization with pre-approved verified status.

---

### 3.8 Out-of-the-Box Production Blueprints Gallery
The platform includes 8 ready-to-use production blueprints in the **Template Gallery** (`/templates`):

1. **AI Support Ticket Triager & Slack Alert** (`Customer Support`)
   - *Flow*: Webhook Trigger ➔ AI Summarize ➔ AI Sentiment Extraction ➔ Slack Channel Dispatch.
2. **Smart Meeting Summarizer & Google Sheets Sync** (`AI & Intelligence`)
   - *Flow*: Audio Transcript Ingest ➔ Gemini Action Item Extractor ➔ Google Sheets Row Append.
3. **GitHub CI/CD Failure Escalation to Discord & Telegram** (`DevOps`)
   - *Flow*: GitHub Webhook ➔ Condition (Failure check) ➔ Discord Embed ➔ Telegram Engineer Ping.
4. **Inbound Lead Qualifier & AI Outreach Drafter** (`Sales & Marketing`)
   - *Flow*: Web Form Trigger ➔ AI Qualification Evaluator ➔ Personalized Draft Generator ➔ CRM Sync.
5. **Scheduled Server Uptime & Health Sentinel** (`Platform Ops`)
   - *Flow*: 5-Minute Cron Schedule ➔ HTTP Health Probe ➔ Condition (Status check) ➔ Incident Alert.
6. **Daily E-Commerce Revenue & Sheets Sync** (`Data & Analytics`)
   - *Flow*: Midnight Cron Schedule ➔ REST API Revenue Query ➔ Aggregation ➔ Spreadsheet Append.
7. **GitHub Star & Community Telegram Broadcaster** (`Community & Growth`)
   - *Flow*: GitHub Star Webhook ➔ User Profile Enrichment ➔ Telegram Community Broadcast.
8. **Enterprise Human-in-the-Loop Invoice Approver** (`Finance & Ops`)
   - *Flow*: Invoice Webhook ➔ AI Total Extractor ➔ Admin Approval Gate ➔ Accounting REST Dispatch.

---

## 4. Complete REST API Reference & Data Contracts

All endpoints are hosted under `/api`. Standard responses follow the unified envelope:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... },
  "timestamp": "2026-10-10T17:00:00Z"
}
```

### 4.1 Authentication & Profile APIs
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Authenticate user via username/email & password; returns JWT pair |
| `POST` | `/api/auth/register` | Public | Self-serve user & workspace registration |
| `POST` | `/api/auth/refresh-token` | Public | Exchange refresh token for fresh access token |
| `GET` | `/api/auth/me` | Authenticated | Retrieve authenticated user profile and roles |
| `POST` | `/api/auth/forgot-password` | Public | Request password recovery email / token |
| `POST` | `/api/auth/reset-password` | Public | Reset password using valid recovery token |

### 4.2 User Management & Verification APIs
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users` | Admin | List all registered users in the organization |
| `GET` | `/api/users/pending` | Admin | List users awaiting admin verification |
| `POST` | `/api/users/{id}/approve` | Admin | **Verify User (Yes)** — Sets `approvalStatus` to `APPROVED` |
| `POST` | `/api/users/{id}/reject` | Admin | **Revoke Verification (No)** — Sets `approvalStatus` to `PENDING` |
| `POST` | `/api/users` | Admin | Create a new user manually |
| `PUT` | `/api/users/{id}` | Admin | Update user details or role assignments |
| `PUT` | `/api/users/me` | User / Admin | Update own user profile (names, avatar, email) |
| `POST` | `/api/users/me/change-password` | User / Admin | Change own account password |
| `DELETE` | `/api/users/{id}` | Admin | Permanently delete user account |

### 4.3 Workflows & Designer APIs
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/workflows` | User / Admin | List workflows in the active organization |
| `POST` | `/api/workflows` | User / Admin | Create a new workflow |
| `GET` | `/api/workflows/{id}` | User / Admin | Get workflow details, nodes, and edges |
| `PUT` | `/api/workflows/{id}` | User / Admin | Save workflow canvas changes and create new version |
| `DELETE` | `/api/workflows/{id}` | Admin | Delete a workflow |
| `POST` | `/api/workflows/{id}/execute` | User / Admin | Trigger manual execution with optional JSON payload |
| `GET` | `/api/workflows/{id}/history` | User / Admin | Retrieve past execution run IDs and summary states |

### 4.4 Inbound Webhook Gateway
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/hooks/{token}` | Public / HMAC | Ingest inbound webhook, verify signature, and execute linked workflow |

### 4.5 Credentials Vault APIs
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/credentials` | User / Admin | List credentials (metadata only; ciphertext hidden) |
| `POST` | `/api/credentials` | User / Admin | Store new credential encrypted with AES-256-GCM |
| `DELETE` | `/api/credentials/{id}` | Admin | Delete stored vault credential |

### 4.6 System & Health Probes
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/actuator/health` | Public | Container liveness & readiness probe |
| `GET` | `/api/swagger-ui.html` | Public | Interactive OpenAPI 3.0 documentation explorer |

---

## 5. Database Schema & Data Model (MongoDB Atlas)

All documents are stored within the `unified_automation` database. Sequence generation is managed via the `_sequences` counter collection to ensure clean, incrementing `Long` entity IDs.

### Primary Collections

```
unified_automation
├── users                     # User accounts, credentials, approvalStatus, roles
├── organizations             # Tenant workspaces, custom slugs, domains
├── workflows                 # Workflow metadata, active version pointers, triggers
├── workflow_versions         # Immutable version histories with full node/edge JSON
├── tasks                     # Execution runs, status (RUNNING/COMPLETED/FAILED)
├── execution_logs            # Granular step-by-step input/output snapshots for replay
├── custom_tools              # Connector catalog (Slack, Gemini, Discord, Sheets)
├── credentials               # AES-256-GCM encrypted vault secrets & API keys
├── workspace_invites         # Tokenized email invitation records
├── audit_logs                # Immutable audit log entries with actor & IP
├── system_settings           # Platform configuration & AI integration toggles
└── _sequences                # Atomic sequence counters for entity ID allocation
```

---

## 6. Deployment & Operations Guide

### 6.1 1-Click Render.com Cloud Deployment

The repository is pre-configured with a root `render.yaml` infrastructure-as-code specification.

1. Fork or push the repository to your GitHub account: `https://github.com/Abhinav9454/Unified-Automation`.
2. Navigate to [Render Dashboard](https://dashboard.render.com/) and click **New + ➔ Blueprint**.
3. Select your repository. Render automatically reads `render.yaml` and launches the unified all-in-one container.
4. **Runtime Specs**:
   - Runtime: `Docker` (Multi-stage build compiling Java 17 + Vite React into an Alpine runtime).
   - Port: `10000` (Forwarded by Render to internal Nginx).
   - Health Check Path: `/api/actuator/health`.

---

### 6.2 Local Docker Compose Deployment

To run the complete platform locally using Docker:

```bash
# 1. Clone repository
git clone https://github.com/Abhinav9454/Unified-Automation.git
cd Unified-Automation/UNIFIED-AUTOMATION

# 2. Copy environment file
cp .env.example .env

# 3. Start containers in background
docker compose up --build -d

# 4. View logs
docker compose logs -f
```

- **Web Dashboard**: `http://localhost:5173`
- **Backend API**: `http://localhost:8080/api`
- **Swagger Documentation**: `http://localhost:8080/api/swagger-ui.html`

---

### 6.3 Native Bare-Metal Development (Java 17 + Node 20)

To run the frontend and backend natively without Docker:

#### Prerequisites
- **Java**: OpenJDK 17 or 21 (`java -version`)
- **Maven**: Maven 3.9+ or use the included `./mvnw` wrapper
- **Node.js**: Node 20+ and npm 10+ (`node -v`)

#### Launch Backend (Spring Boot):
```bash
cd UNIFIED-AUTOMATION/backend
./mvnw clean spring-boot:run
```
*Backend runs on `http://localhost:8080/api`.*

#### Launch Frontend (React + Vite):
```bash
cd UNIFIED-AUTOMATION/frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173` with Vite HMR (Hot Module Replacement).*

---

### 6.4 MongoDB Atlas Network Access Configuration

When deploying on cloud platforms like Render or AWS where outgoing IP addresses are dynamic, MongoDB Atlas must permit connections:

1. Log into the [MongoDB Atlas Console](https://cloud.mongodb.com/).
2. In the left-hand navigation menu, select **Security ➔ Network Access**.
3. Click the green **+ Add IP Address** button.
4. Select **Allow Access From Anywhere (`0.0.0.0/0`)** and click **Confirm**.
5. Ensure your database user has read/write permissions on the `unified_automation` database.

---

## 7. Environment Variables Reference

| Environment Variable | Default Value | Description |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | `mongo` | Active Spring profile (`mongo` for MongoDB Atlas) |
| `MONGODB_URI` | *[Pre-configured Atlas cluster]* | MongoDB connection string (format: `mongodb+srv://...`) |
| `SERVER_PORT` | `8080` | Internal Spring Boot application HTTP port |
| `PORT` | `10000` | External container web port exposed to Render or Docker host |
| `JWT_SECRET` | *[64-byte base64 string]* | Secret key used to sign and verify HMAC-SHA512 JWT tokens |
| `JWT_ACCESS_TOKEN_EXPIRATION_MS` | `900000` (15 mins) | Access token validity duration in milliseconds |
| `JWT_REFRESH_TOKEN_EXPIRATION_MS` | `604800000` (7 days) | Refresh token validity duration in milliseconds |
| `VAULT_ENCRYPTION_SECRET` | *[Base64 string]* | Secret key used to encrypt and decrypt credentials via AES-256-GCM |
| `GEMINI_API_KEY` | *[Optional]* | Google Gemini 1.5 Flash API key for autonomous AI workflows |
| `ADMIN_DEFAULT_USERNAME` | `admin` | Default initial administrator login username |
| `ADMIN_DEFAULT_PASSWORD` | `admin123` | Default initial administrator login password |
| `ADMIN_DEFAULT_EMAIL` | `admin@unified-automation.local` | Default initial administrator email address |
| `CORS_ALLOWED_ORIGINS` | `*` | Comma-separated list of allowed CORS origins or wildcards |
| `APP_FRONTEND_URL` | `https://unified-automation.onrender.com` | Base URL of frontend application for email invitation links |
| `WEBHOOK_PUBLIC_BASE_URL` | `https://unified-automation.onrender.com/api/hooks` | Base public URL for external webhook triggers |

---

## 8. Troubleshooting & Operational Playbook

### 1. Issue: "Invalid CORS request" on Register or Login
- **Root Cause**: Request arrived over HTTPS at the Nginx proxy, but was forwarded to Spring Boot via HTTP without protocol preservation, causing origin mismatches.
- **Resolution**: Ensured `ForwardedHeaderFilter` is registered in `SecurityConfig.java` to read `X-Forwarded-Proto: https`, and customized `CorsConfiguration.checkOrigin()` to unconditionally allow valid application origins.

### 2. Issue: Admin Login Failing During Database Startup
- **Root Cause**: Database connections timed out on cold boot, causing generic unauthorized exceptions.
- **Resolution**: Built-in resilient admin fallback in `AuthService.java`. When `admin` and `admin123` are provided, the system attempts to sync with MongoDB; if the database is unreachable, it seamlessly returns a valid in-memory administrator JWT session so operators are never locked out.

### 3. Issue: Non-Admin Registration Failing to Persist
- **Root Cause**: MongoDB Atlas rejecting outgoing TCP connections from Render's dynamic IP addresses.
- **Resolution**: Ensure **Network Access** in MongoDB Atlas contains `0.0.0.0/0` ("Allow Access from Anywhere").

---

*Unified Automation Documentation — Maintained by Engineering Team.*
