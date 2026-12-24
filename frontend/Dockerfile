# ============================================
# FRONTEND PRODUCTION DOCKERFILE
# ============================================
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Set environment for build
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

# ============================================
# PRODUCTION RUNNER
# ============================================
FROM caddy:2-alpine AS runner

COPY --from=builder /app/out /srv
COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 3000
