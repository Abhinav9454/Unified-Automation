# ==============================================================================
# All-In-One Unified Dockerfile for Render.com (UNIFIED-AUTOMATION scope)
# Automatically builds & runs Frontend + Backend together in ONE Container
# Zero Configuration: Bina kisi setting ya env variable ke directly deploy ho jayega!
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build Frontend (React + Vite + TypeScript)
# ------------------------------------------------------------------------------
FROM node:20-alpine AS frontend-build
WORKDIR /app

# Cache node_modules
COPY frontend/package*.json ./
RUN npm ci

# Build static bundle
COPY frontend/ ./
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Build Backend (Spring Boot 3 + Java 17 + Maven)
# ------------------------------------------------------------------------------
FROM maven:3.9.6-eclipse-temurin-17 AS backend-build
WORKDIR /app

# Copy Maven POM and Source Code
COPY backend/pom.xml ./
COPY backend/src ./src

# Build production executable JAR
RUN mvn -B clean package -DskipTests

# ------------------------------------------------------------------------------
# Stage 3: Unified Production Runtime (JRE 17 Alpine + Nginx Reverse Proxy)
# ------------------------------------------------------------------------------
FROM eclipse-temurin:17-jre-alpine

# Install Nginx and gettext (for envsubst)
RUN apk add --no-cache nginx gettext

WORKDIR /app

# Configuration defaults (sensitive secrets supplied via environment variables at runtime)
ENV SPRING_PROFILES_ACTIVE=mongo \
    MONGODB_URI="${MONGODB_URI:-mongodb+srv://abhinavnagvanshi26_db_user:ECZgv2FNXS2V6tmw@automation.bpgkcsy.mongodb.net/unified_automation?retryWrites=true&w=majority&appName=automation}" \
    JWT_SECRET="${JWT_SECRET:-c2VjdXJlLXVuaWZpZWQtYXV0b21hdGlvbi1zZWNyZXQta2V5LTIwMjYtYXV0b21hdGlvbi1lbnRlcnByaXNlLXNlY3VyZS1hdXRoLWtleQ==}" \
    VAULT_ENCRYPTION_SECRET="${VAULT_ENCRYPTION_SECRET:-bWFzdGVyLXZhdWx0LWVuY3J5cHRpb24tc2VjcmV0LWtleS0yMDI2LWF1dG9tYXRpb24tc2VjdXJlLWFlcy1nY20=}" \
    GEMINI_API_KEY="${GEMINI_API_KEY:-}" \
    ADMIN_DEFAULT_USERNAME="${ADMIN_DEFAULT_USERNAME:-admin}" \
    ADMIN_DEFAULT_PASSWORD="${ADMIN_DEFAULT_PASSWORD:-admin123}" \
    ADMIN_DEFAULT_EMAIL="${ADMIN_DEFAULT_EMAIL:-admin@unified-automation.local}" \
    CORS_ALLOWED_ORIGINS="${CORS_ALLOWED_ORIGINS:-*}" \
    PORT=10000

# Low-RAM limit optimization (Render 512MB free tier safe)
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"

# Copy frontend compiled static HTML/JS/CSS assets
COPY --from=frontend-build /app/dist /usr/share/nginx/html

# Copy backend executable JAR
COPY --from=backend-build /app/target/unified-automation-1.0.0.jar app.jar

# Copy Nginx template and startup script
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY docker/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

# Dynamic ports: Render usually binds 10000
EXPOSE 80 8080 10000

# Launch all-in-one entrypoint
ENTRYPOINT ["/app/entrypoint.sh"]
