# Unified Automation Backend

This Spring Boot application provides the API, authentication, workflow execution, scheduling, WebSocket events, and database access for Unified Automation.

## Responsibilities

- JWT authentication and role-based authorization.
- Organization, user, workflow, task, credential, and audit-log management.
- Manual, webhook-driven, and scheduled workflow execution.
- Quartz scheduling and live execution updates through WebSocket/STOMP.
- Swagger API documentation and health monitoring.

## Requirements

- Java 17 JDK
- Maven 3.9+
- MongoDB Atlas

Docker is recommended when Maven is not installed locally.

## Run with Docker

From the repository root:

```bash
docker compose up --build -d backend
```

The API is available at `http://localhost:8080/api`.

## Run Locally

1. Set `MONGODB_URI` to your MongoDB Atlas connection string.
2. Run:

```bash
mvn spring-boot:run
```

## Build and Test

```bash
mvn clean package
mvn test
```

The JAR is generated in `target/`. This folder is generated and should not be committed.

## Profiles

| Profile | Purpose | File |
| --- | --- | --- |
| `dev` | Local development | `application-dev.properties` |
| `prod` | Environment-based deployment | `application-prod.properties` |

Run a profile explicitly:

```bash
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

## Endpoints

| Purpose | Address |
| --- | --- |
| API base URL | `http://localhost:8080/api` |
| Swagger UI | `http://localhost:8080/api/swagger-ui.html` |
| OpenAPI JSON | `http://localhost:8080/api/api-docs` |
| Health check | `http://localhost:8080/api/actuator/health` |
| WebSocket endpoint | `ws://localhost:8080/api/ws` |

## Database Migrations

MongoDB indexes are created automatically from document annotations when the application starts.

## Configuration

Common settings are in `src/main/resources/application.properties`.

| Setting | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string for the `mongo` profile |
| `jwt.secret` | JWT signing secret |
| `cors.allowed-origins` | Allowed frontend origins |
| `app.frontend.url` | Frontend address used by the backend |
| `gemini.api-key` | Optional chat-assistant key |

Do not commit production passwords, API keys, or JWT secrets. Provide them through environment variables or a secure deployment platform.

The application runs with the `mongo` profile by default. Set `MONGODB_URI` before starting the backend; the URI must include the Atlas database name, for example `...mongodb.net/unified_automation`.

## Package Layout

```text
src/main/java/com/unified/automation/
├── config/        Application, security, and WebSocket configuration
├── controller/    HTTP endpoints
├── dto/           Request and response models
├── entity/        JPA entities
├── repository/    Database access interfaces
├── scheduler/     Quartz scheduling
├── service/       Business logic
└── util/          Shared helper classes
```

