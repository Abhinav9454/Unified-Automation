# Unified Automation

Unified Automation is a self-hosted workflow automation platform. It helps teams create, schedule, run, and monitor workflows from one web application.

## Project Overview

| Part | Purpose | Main Technologies |
| --- | --- | --- |
| Frontend | Web interface for users and administrators | React, TypeScript, Vite, Ant Design |
| Backend | REST API, authentication, workflow execution | Java 17, Spring Boot, JPA, Quartz |
| Database | Persistent application data | MySQL 8 and Flyway |
| Deployment | Local multi-service environment | Docker Compose and Nginx |

## Key Features

- JWT login, registration, and role-based access.
- Multi-organization workspaces.
- Workflow designer with manual execution, webhooks, and schedules.
- Task execution logs and live status updates using WebSocket/STOMP.
- Workflow versions, approvals, audit logs, API keys, and encrypted credentials.
- Dashboards, reports, custom tools, and an optional chat assistant.

## Prerequisites

The easiest way to run the project is Docker. Install Docker Desktop.

For development without Docker, install Java 17, Maven 3.9+, Node.js 20+, and MySQL 8.

## Quick Start with Docker

Run this command from the project root:

```bash
docker compose up --build -d
```

Open the application at [http://localhost:5173](http://localhost:5173).

| Service | Address |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8080/api |
| Swagger UI | http://localhost:8080/api/swagger-ui.html |
| Health check | http://localhost:8080/api/actuator/health |
| MySQL | `localhost:3308` |

Useful Docker commands:

```bash
docker compose ps
docker compose logs -f backend
docker compose down
```

> `docker compose down` keeps the database volume. Use `docker compose down -v` only when you intentionally want to remove all local database data.

## Default Development Account

On a new database, the backend creates a development super-admin account.

| Field | Value |
| --- | --- |
| Username | `admin` |
| Password | `admin123` |

Change this account and all credentials before deploying anywhere outside your local machine.

## Run Without Docker

### Start the backend

Start MySQL, then update `backend/src/main/resources/application-dev.properties` if its connection settings differ from your machine.

```bash
cd backend
mvn spring-boot:run
```

### Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs on `http://localhost:5173` and forwards `/api` requests to the local backend.

## Project Structure

```text
UNIFIED-AUTOMATION/
├── backend/           Spring Boot API and Flyway migrations
├── frontend/          React application
├── docker-compose.yml Local Docker setup
├── package.json       Root convenience commands
└── README.md          Project documentation
```

## Important Notes

- Flyway manages database changes in `backend/src/main/resources/db/migration`.
- Add a new Flyway migration for every schema change; do not edit migrations already applied to a shared database.
- Docker Compose uses development credentials. Use environment variables or a secrets manager in production.
- The optional chat assistant uses `gemini.api-key`; the app uses a fallback response when it is not configured.

## More Documentation

- [Backend guide](backend/README.md)
- [Frontend guide](frontend/README.md)

