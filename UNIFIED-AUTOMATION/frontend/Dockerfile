# ==============================================================================
# Multi-stage Dockerfile for Unified Automation Frontend
# Fully compatible with Render.com and Local Docker Compose
# ==============================================================================

# Stage 1: Build the production static bundle using Node.js
FROM node:20-alpine AS build
WORKDIR /app

# Cache node_modules layer
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Stage 2: Serve via Nginx Alpine with dynamic $PORT support
FROM nginx:1.27-alpine

# Default PORT fallback if not provided by host/Render
ENV PORT=80

# Nginx 1.19+ auto-processes templates in /etc/nginx/templates/*.template with envsubst
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80 10000

CMD ["nginx", "-g", "daemon off;"]
