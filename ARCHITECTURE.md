# Architecture Overview

## Monorepo Layout
This repository uses **npm workspaces** to share code cleanly across services while supporting both unified Docker execution and independent local development:
- `packages/shared` (`@saas/shared`): Single source of truth for Zod validation schemas, RBAC permission matrices, and subscription plan limits.
- `apps/api` (`@saas/api`): Modular **NestJS** REST API with Prisma ORM, Swagger/OpenAPI documentation (`/api/docs`), JWT + HttpOnly refresh token rotation, and Stripe integration.
- `apps/web` (`@saas/web`): **React + Vite** SPA using TanStack Query, React Router, and Tailwind CSS.

## Multi-Tenancy & Data Isolation
1. **Header-based Tenant Context:** Every tenant-scoped request carries `x-organization-id`.
2. **`TenantGuard`:** Verifies that the authenticated user (`req.user.userId`) has an active `Membership` row for the requested `organizationId`. If not, it throws `403 Forbidden`.
3. **Scoped Queries:** Services always filter by `tenant.organizationId`, preventing cross-tenant data leaks.

## Role-Based Access Control (RBAC)
1. Roles: `OWNER > ADMIN > MEMBER > VIEWER`.
2. Endpoints declare required permissions via `@RequirePermission('team:invite')`.
3. `RbacGuard` reads the metadata and checks `hasPermission(req.tenant.role, requiredPermission)` from `@saas/shared`.
4. The React frontend uses the exact same `hasPermission` function via `useAuth().can(...)` to hide or disable unauthorized actions.

## Billing & Demo Mode
- When `STRIPE_SECRET_KEY` is configured, `BillingService` creates real Stripe Checkout & Customer Portal sessions and verifies webhook signatures using `rawBody`.
- When `STRIPE_SECRET_KEY` is omitted, `BillingService` runs in **Demo Billing Mode**, allowing instant plan switching in the UI while still enforcing plan limits (`maxMembers`, `maxProjects`) and writing `AuditLog` entries.
