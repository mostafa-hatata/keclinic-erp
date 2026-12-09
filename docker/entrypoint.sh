#!/bin/sh
set -e
# The platform applies database migrations before it starts (safe with many replicas: advisory lock).
if [ "$APP" = "platform" ] && [ "${SKIP_MIGRATIONS:-0}" != "1" ]; then
  node "${APP_DIR:-/app}/migrate/migrate.mjs"
fi
exec node "${APP_DIR:-/app}/apps/$APP/server.js"
