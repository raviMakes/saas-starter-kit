# SaaS Starter Kit

[![CI](https://github.com/raviMakes/saas-starter-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/raviMakes/saas-starter-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)

Production-ready, multi-tenant **SaaS Starter Kit** built as a TypeScript monorepo with **NestJS**, **React (Vite)**, **Prisma + PostgreSQL**, **Redis**, **RBAC**, **Stripe Billing**, and **Docker Compose**.

---

## Architecture

```mermaid
flowchart TD
    Browser["React + Vite SPA (:5173)"] -->|REST + JWT + x-organization-id| API["NestJS API (:4000)"]
    API --> Guards["JwtAuthGuard -> TenantGuard -> RbacGuard"]
    Guards --> Modules["Auth · Organizations · Team · Billing · Projects · AuditLogs"]
    Modules --> Prisma["Prisma ORM"]
    Prisma --> PG[("PostgreSQL 16")]
    Modules --> Redis[("Redis 7")]
    Modules --> Stripe["Stripe API / Demo Mode"]
```

## Key Features

- **Multi-Tenancy:** Organization/workspace model with workspace switcher, slug routing, and strict `TenantGuard` isolation.
- **Authentication:** Email/password (bcryptjs) with short-lived JWT access tokens + HttpOnly refresh token rotation, plus one-click **Demo Login** for seeded roles.
- **Role-Based Access Control (RBAC):** Shared `OWNER`, `ADMIN`, `MEMBER`, and `VIEWER` permission matrix enforced on both NestJS guards (`@RequirePermission`) and React UI (`can()`).
- **Team Management:** Token-based email invitations (`/invite/:token`), role updates, member removal, and last-owner protection.
- **Billing & Plan Limits:** Stripe Checkout, Customer Portal, raw-body webhook verification, and plan limit enforcement (`FREE`, `PRO`, `ENTERPRISE`) with an automatic **Demo Billing Mode** when Stripe keys are omitted.
- **Audit Logs & Swagger Docs:** Chronological security audit trail and interactive OpenAPI docs at `/api/docs`.

---

## Option 1: Run Everything with Docker (Recommended)

Starts **PostgreSQL**, **Redis**, **NestJS API**, and **React Web (Nginx)** together:

```bash
docker compose up --build
```

- **Web App:** http://localhost:5173
- **API & Swagger Docs:** http://localhost:4000/api/docs

To seed the demo accounts & workspaces inside the running API container:

```bash
docker compose exec api npm run db:seed --workspace=@saas/api
```

---

## Option 2: Run Without Docker (Separately or Together)

1. **Install dependencies & build shared package:**

```bash
npm install
npm run build:shared
```

2. **Configure environment:**

```bash
cp .env.example apps/api/.env
# Update DATABASE_URL in apps/api/.env to point to your PostgreSQL instance
```

3. **Push schema & seed demo data:**

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

4. **Start API and Web separately (or together):**

```bash
# Run both together:
npm run dev

# Or run separately in two terminals:
npm run dev:api   # NestJS API on http://localhost:4000
npm run dev:web   # React + Vite on http://localhost:5173
```

---

## Demo Credentials (Seeded)

| Role | Email | Password | Workspaces |
| :--- | :--- | :--- | :--- |
| **OWNER** | `owner@acme.dev` | `Password123!` | Acme Corp (PRO), Startup Lab (FREE) |
| **ADMIN** | `admin@acme.dev` | `Password123!` | Acme Corp (PRO) |
| **MEMBER** | `member@acme.dev` | `Password123!` | Acme Corp (PRO) |

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start `@saas/shared` (watch), `@saas/api`, and `@saas/web` concurrently |
| `npm run dev:api` | Start NestJS API only |
| `npm run dev:web` | Start React + Vite frontend only |
| `npm run typecheck` | TypeScript check across all workspaces |
| `npm test` | Run Jest (`apps/api`) and Vitest (`apps/web`) unit tests |
| `npm run build` | Build `@saas/shared`, `@saas/api`, and `@saas/web` |
| `npm run docker:up` | Build and start full stack via Docker Compose |
