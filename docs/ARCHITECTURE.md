# MARKFLOW AI — System Architecture

## 1. Architectural Pattern
MARKFLOW AI uses a decoupled **Client–Server REST Architecture** organized in a monorepo (`frontend/` and `backend/`).

```text
React + TypeScript SPA (Vite)
        │  HTTPS / JSON (Axios + Bearer JWT)
        ▼
Express.js REST API (TypeScript)
  ├── CORS & Security Headers
  ├── Request Validation (Zod)
  ├── Auth & RBAC Middleware (JWT + Roles + Workspace Isolation)
  ├── Controllers & Services
  └── Mongoose ODM
        │
        ▼
MongoDB (Local / Atlas)
```

## 2. Backend Layering
- **`config/`**: Environment validation and MongoDB connection lifecycle management.
- **`models/`**: Mongoose schemas, indexes, and pre-save hooks (e.g., password hashing).
- **`validators/`**: Zod schemas validating `body`, `params`, and `query` before controllers run.
- **`middleware/`**:
  - `auth.middleware.ts`: Extracts and verifies JWT, attaches user & `workspaceId` to `req.user`.
  - `role.middleware.ts`: Enforces RBAC (`ADMIN`, `MARKETING_MANAGER`, `CONTENT_CREATOR`).
  - `validate.middleware.ts`: Runs Zod schema validation and forwards structured 400 errors.
  - `error.middleware.ts`: Centralized error handler returning standardized JSON responses without leaking stack traces in production.
- **`controllers/`**: HTTP request/response mapping.
- **`services/`**: Business logic, password/token helpers, and database queries.
- **`routes/`**: Express routers grouped by domain (`/health`, `/auth`, `/brands`).

## 3. Multi-Tenancy & Security Boundaries
- Every authenticated user belongs to a `Workspace` (`workspaceId`).
- All domain queries (e.g., `BrandProfile`) are strictly scoped by `workspaceId: req.user.workspaceId`.
- Role enforcement happens exclusively on the backend; frontend role checks only control UI presentation.

## 4. Frontend Layering
- **`contexts/`**: `AuthContext` manages authenticated user state, token persistence, and session restoration via `/api/auth/me`.
- **`services/`**: Typed Axios client with automatic Authorization header injection and 401 response handling.
- **`routes/`**: `ProtectedRoute` guard protecting application views.
- **`components/`**: Reusable UI primitives (`common/`), SaaS navigation shell (`layout/`), KPI/chart widgets (`dashboard/`), and Brand DNA forms (`forms/`).
- **`pages/`**: Domain views for Auth, Dashboard, Brand DNA, Settings, and Day 2–5 placeholders.
