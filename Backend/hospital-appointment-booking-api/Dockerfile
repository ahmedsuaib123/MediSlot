# Stage 1: Base environment
FROM node:24-bookworm-slim AS base

WORKDIR /app

ARG PNPM_VERSION=12.30.1

RUN npm install -g pnpm@${PNPM_VERSION}

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        python3 \
        make \
        g++ \
    && rm -rf /var/lib/apt/lists/*


# Stage 2: Build application
FROM base AS builder

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile

COPY nest-cli.json tsconfig.json tsconfig.build.json ./

COPY src ./src

RUN pnpm run build


# Stage 3: Production dependencies
FROM base AS production-dependencies

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --prod --frozen-lockfile

RUN node -e "require('bcrypt')"


# Stage 4: Production runtime
FROM node:24-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY package.json ./

COPY --from=production-dependencies \
    /app/node_modules ./node_modules

COPY --from=builder /app/dist ./dist

RUN mkdir -p /app/uploads/profiles \
    && chown -R node:node /app/uploads

USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]