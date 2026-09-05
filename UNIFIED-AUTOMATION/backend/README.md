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
- MySQL 8

Docker is recommended when Maven or MySQL is not installed locally.

## Run with Docker

From the repository root:

```bash
docker compose up --build -d backend
```

The API is available at `http://localhost:8080/api`.

## Run Locally

1. Start MySQL and create the `automation_db` database.
2. Update `src/main/resources/application-dev.properties` if the database connection differs from the default development setup.
3. Run:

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

Flyway applies migrations automatically at startup.

- Files are in `src/main/resources/db/migration`.
- Use the format `V<number>__description.sql`.
- Create a new migration for every schema change.
- Never rename or modify a migration already used by a shared database.

## Configuration

Common settings are in `src/main/resources/application.properties`.

| Setting | Purpose |
| --- | --- |
| `spring.datasource.*` | MySQL connection details |
| `jwt.secret` | JWT signing secret |
| `cors.allowed-origins` | Allowed frontend origins |
| `app.frontend.url` | Frontend address used by the backend |
| `gemini.api-key` | Optional chat-assistant key |

Do not commit production passwords, API keys, or JWT secrets. Provide them through environment variables or a secure deployment platform.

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

