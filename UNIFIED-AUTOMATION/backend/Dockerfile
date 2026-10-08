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

# Render dynamic port support ($PORT default 10000 on Render, 8080 locally)
ENV PORT=8080
EXPOSE 8080 10000

# JVM container flags: Auto-adapts to Render RAM limits (prevents Linux OOM kills on 512MB tier)
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dserver.port=${PORT} -jar app.jar"]
