# One Dockerfile for both apps:  docker build --build-arg APP=platform .  (or APP=web)
# Coolify: Build Pack = Dockerfile, set build arg APP per resource.
ARG NODE_VERSION=22-alpine

FROM node:${NODE_VERSION} AS build
RUN corepack enable
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/platform/package.json apps/platform/
COPY apps/web/package.json apps/web/
COPY packages/db/package.json packages/db/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile
COPY . .
ARG APP=platform
ARG NEXT_PUBLIC_APP_URL=https://app.keclinic.online
ARG NEXT_PUBLIC_SITE_URL=https://keclinic.online
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN pnpm --filter @keclinic/${APP} build
# public/ is not part of the standalone output; make sure it exists so the COPY below works for both apps.
RUN mkdir -p apps/${APP}/public
RUN if [ "$APP" = "platform" ]; then pnpm --filter @keclinic/db bundle:migrate; else mkdir -p packages/db/dist packages/db/drizzle; fi

FROM node:${NODE_VERSION} AS runner
ARG APP=platform
ARG APP_VERSION=dev
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 APP=${APP} APP_VERSION=${APP_VERSION} \
    MIGRATIONS_DIR=/app/migrations
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app && apk add --no-cache wget
COPY --from=build --chown=app:app /repo/apps/${APP}/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/${APP}/.next/static ./apps/${APP}/.next/static
COPY --from=build --chown=app:app /repo/apps/${APP}/public ./apps/${APP}/public
COPY --from=build --chown=app:app /repo/packages/db/dist/ ./migrate/
COPY --from=build --chown=app:app /repo/packages/db/drizzle ./migrations
COPY --chown=app:app docker/entrypoint.sh /entrypoint.sh
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:3000/$( [ "$APP" = platform ] && echo api/health || echo robots.txt )" >/dev/null || exit 1
ENTRYPOINT ["/bin/sh", "/entrypoint.sh"]
