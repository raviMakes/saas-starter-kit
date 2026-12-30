FROM node:20-alpine AS builder
WORKDIR /app

# Copy workspace manifests
COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

RUN npm install --workspace=@saas/shared --workspace=@saas/api --include-workspace-root

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Build shared package, generate Prisma client, and build NestJS API
RUN npm run build --workspace=@saas/shared
RUN npx --workspace=@saas/api prisma generate
RUN npm run build --workspace=@saas/api

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/shared/dist ./packages/shared/dist
COPY apps/api/package.json ./apps/api/
COPY apps/api/prisma ./apps/api/prisma
COPY apps/api/dist ./apps/api/dist
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 4000

CMD ["sh", "-c", "npx --workspace=@saas/api prisma db push --skip-generate && node apps/api/dist/main.js"]
