#!/bin/sh
set -e

# Default PORT fallback if not provided by Render (Render assigns PORT=10000)
export PORT=${PORT:-10000}

echo "================================================================"
echo " Starting Unified Automation All-in-One Container"
echo " External Web Port (Render): $PORT"
echo " Internal Backend Port: 8080"
echo "================================================================"

# Replace ${PORT} placeholder in Nginx configuration
mkdir -p /etc/nginx/http.d /run/nginx
envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/http.d/default.conf

# Start Java Spring Boot backend in background on internal port 8080
echo "==> Launching Spring Boot backend on internal port 8080..."
SERVER_PORT=8080 PORT=8080 java $JAVA_OPTS -Dserver.port=8080 -jar /app/app.jar &
BACKEND_PID=$!

# Start Nginx in background
echo "==> Launching Nginx reverse proxy on port $PORT..."
nginx -g "daemon off;" &
NGINX_PID=$!

# Signal handler
cleanup() {
    echo "==> Shutting down services..."
    kill -TERM "$BACKEND_PID" "$NGINX_PID" 2>/dev/null || true
    wait "$BACKEND_PID" 2>/dev/null || true
    wait "$NGINX_PID" 2>/dev/null || true
    exit 0
}

trap cleanup INT TERM

# Monitor processes
while kill -0 "$BACKEND_PID" 2>/dev/null && kill -0 "$NGINX_PID" 2>/dev/null; do
    sleep 2
done

echo "==> A service has stopped unexpectedly. Container exiting."
kill -TERM "$BACKEND_PID" "$NGINX_PID" 2>/dev/null || true
exit 1
