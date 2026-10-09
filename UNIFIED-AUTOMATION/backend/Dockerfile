# ==============================================================================
# Multi-stage Dockerfile for Unified Automation Backend
# Fully compatible with Render.com, Cloud Run, and Local Docker Compose
# ==============================================================================

# Stage 1: Build the Java Spring Boot executable JAR using Maven
FROM maven:3.9.6-eclipse-temurin-17 AS build
WORKDIR /app

# Copy project specification and source code
COPY pom.xml .
COPY src ./src

# Build production executable JAR (skipping test execution for faster deployment)
RUN mvn -B clean package -DskipTests

# Stage 2: Minimalist production runtime using Temurin JRE on Alpine
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Security: Run as dedicated non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Copy executable JAR from build stage
COPY --from=build /app/target/unified-automation-1.0.0.jar app.jar

# Configuration defaults (sensitive secrets supplied via environment variables at runtime)
ENV SPRING_PROFILES_ACTIVE=mongo \
    MONGODB_URI="${MONGODB_URI:-mongodb://localhost:27017/unified_automation}" \
    JWT_SECRET="${JWT_SECRET:-}" \
    VAULT_ENCRYPTION_SECRET="${VAULT_ENCRYPTION_SECRET:-}" \
    GEMINI_API_KEY="${GEMINI_API_KEY:-}" \
    ADMIN_DEFAULT_USERNAME="${ADMIN_DEFAULT_USERNAME:-admin}" \
    ADMIN_DEFAULT_PASSWORD="${ADMIN_DEFAULT_PASSWORD:-admin123}" \
    ADMIN_DEFAULT_EMAIL="${ADMIN_DEFAULT_EMAIL:-admin@unified-automation.local}" \
    CORS_ALLOWED_ORIGINS="${CORS_ALLOWED_ORIGINS:-*}" \
    PORT=10000

# JVM container flags: Auto-adapts to Render RAM limits (prevents Linux OOM kills on 512MB tier)
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dserver.port=${PORT} -jar app.jar"]
