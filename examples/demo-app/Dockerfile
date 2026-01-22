# Credential ID Demo App
FROM node:20-alpine AS builder

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy all source files first (needed for prepare script during install)
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages/react packages/react
COPY examples/demo-app examples/demo-app

# Install dependencies (prepare script will build SDK)
RUN pnpm install --frozen-lockfile || pnpm install

# Build demo app with environment variables
ARG VITE_SOLANA_NETWORK=devnet
ARG VITE_API_ENDPOINT=http://localhost:3006
ARG VITE_PROGRAM_ID=FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt
ENV VITE_SOLANA_NETWORK=$VITE_SOLANA_NETWORK
ENV VITE_API_ENDPOINT=$VITE_API_ENDPOINT
ENV VITE_PROGRAM_ID=$VITE_PROGRAM_ID

RUN pnpm --filter credential-id-demo build

# Production stage
FROM node:20-alpine AS runner

WORKDIR /app

RUN apk add --no-cache dumb-init

# Install serve
RUN npm install -g serve

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 app

# Copy built assets
COPY --from=builder /app/examples/demo-app/dist ./dist

# Change ownership
RUN chown -R app:nodejs /app

USER app

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["serve", "-s", "dist", "-l", "3000"]
