# The web image for production (infra/deploy). Built from the repository root, because the app
# uses the workspace packages: docker build -f apps/web/Dockerfile .
FROM node:22-slim AS build
ENV PNPM_HOME=/pnpm PATH="/pnpm:$PATH" NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @findspace/web...
# Read at build time for the rewrites and the sitemap; compose.prod.yaml passes API_URL and
# SITE_URL again at run time.
ARG SITE_STAGE=preview
ENV SITE_STAGE=$SITE_STAGE
ARG API_URL=http://api:8000
ARG SITE_URL
ARG MEDIA_ORIGIN
ENV API_URL=$API_URL SITE_URL=$SITE_URL MEDIA_ORIGIN=$MEDIA_ORIGIN
RUN pnpm --filter @findspace/web build

FROM node:22-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PNPM_HOME=/pnpm PATH="/pnpm:$PATH"
RUN corepack enable
WORKDIR /repo
COPY --from=build /repo /repo
WORKDIR /repo/apps/web
EXPOSE 3000
CMD ["pnpm", "start", "--port", "3000"]
