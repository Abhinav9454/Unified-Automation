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

# Complete default environment configurations (zero manual setup required on Render)
ENV SPRING_PROFILES_ACTIVE=mongo \
    MONGODB_URI="mongodb+srv://abhinavnagvanshi26_db_user:ECZgv2FNXS2V6tmw@automation.bpgkcsy.mongodb.net/unified_automation?retryWrites=true&w=majority&appName=automation" \
    JWT_SECRET="c2VjdXJlLXVuaWZpZWQtYXV0b21hdGlvbi1zZWNyZXQta2V5LTIwMjYtYXV0b21hdGlvbi1lbnRlcnByaXNlLXNlY3VyZS1hdXRoLWtleQ==" \
    VAULT_ENCRYPTION_SECRET="bWFzdGVyLXZhdWx0LWVuY3J5cHRpb24tc2VjcmV0LWtleS0yMDI2LWF1dG9tYXRpb24tc2VjdXJlLWFlcy1nY20=" \
    GEMINI_API_KEY="AQ.Ab8RN6LOz66IhAosfNJ4dprTsPkmRvMs_pDivfS7Dck24m1-Hg" \
    ADMIN_DEFAULT_USERNAME="admin" \
    ADMIN_DEFAULT_PASSWORD="admin123" \
    ADMIN_DEFAULT_EMAIL="admin@unified-automation.local" \
    CORS_ALLOWED_ORIGINS="*" \
    PORT=10000

# JVM container flags: Auto-adapts to Render RAM limits (prevents Linux OOM kills on 512MB tier)
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dserver.port=${PORT} -jar app.jar"]
