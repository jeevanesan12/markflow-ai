# MARKFLOW AI — AI Marketing Command Center

> **"One brief. Every channel. One intelligent workflow."**

MARKFLOW AI is a multi-tenant AI-powered Marketing & Social Media Content Automation SaaS platform designed for digital marketing agencies, marketing teams, content creators, and businesses managing multiple brand accounts.

---

## Problem Statement

Modern marketing teams rely on fragmented tools to maintain brand guidelines, draft campaign copy, adapt assets across platforms, manage editorial approvals, schedule posts, publish externally, and analyze outcomes. MARKFLOW AI unifies the entire marketing lifecycle around a centralized **Brand DNA Engine** with strict workspace isolation and role-based governance.

---

## Key Features

- **Workspace-Isolated Multi-Tenancy & RBAC**: JWT + bcrypt authentication with backend-enforced `ADMIN`, `MARKETING_MANAGER`, and `CONTENT_CREATOR` permissions.
- **Brand DNA Engine**: 12-field workspace brand profiles (tone, writing style, audience, products/services, preferred/prohibited hashtags, words to avoid) injected into every AI generation and post-processed for compliance.
- **AI Marketing Studio (Groq + Deterministic Fallback)**:
  - Campaign Strategy Generator
  - Multi-Platform Social Composer (LinkedIn, Instagram, Facebook)
  - AI Blog Writer with individual section regeneration & preview
  - Campaign DNA Repurposing Engine with per-channel regeneration
  - Marketing Intelligence (Hashtag Assistant, SEO Audit, Deterministic Readability, English/Tamil/Hindi Localization, and Manual Comment Reply Assistant)
- **Editorial Approval Workflow**: `DRAFT -> IN_REVIEW -> APPROVED -> SCHEDULED -> PUBLISHED` (plus `REJECTED`, `REVISION_REQUESTED`, `FAILED`, `CANCELLED`), atomic anti-race approval locking, self-approval prevention, approval invalidation on post-approval edits, and immutable `WorkflowHistory` audit logs.
- **Persistent Content Calendar & Scheduling (`node-cron`)**: Daily/Weekly/Monthly calendar views, IANA timezone-to-UTC conversion, atomic job claiming, exponential backoff retries, and in-app notifications.
- **Real External Integrations**:
  - **LinkedIn**: OAuth 2.0 (`openid profile w_member_social`) with CSRF-signed `state` and `POST https://api.linkedin.com/rest/posts`.
  - **WordPress**: REST API (`/wp-json/wp/v2/posts`) with Application Password authentication over HTTPS.
  - **Security**: AES-256-GCM encryption at rest for tokens/passwords, rate limiting, and zero secret leakage.
- **Analytics, AI Usage & Weekly Reports**: Real MongoDB aggregations, AI token/cost tracking (`AIUsageLog`), Campaign Intelligence insights, and AI-assisted Weekly Performance Reports grounded strictly in verified metrics.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend**: Node.js, Express.js, TypeScript, Zod, Mongoose ODM, `node-cron`, Helmet, CORS
- **Database**: MongoDB / MongoDB Atlas
- **AI**: Groq API (`llama-3.3-70b-versatile`) + Deterministic Fallback Provider
- **External APIs**: LinkedIn OAuth 2.0 & REST Posts API, WordPress REST API v2
- **Testing & Deployment**: Jest, ts-jest, Supertest, Docker, Nginx, Vercel (frontend), Render (backend)

---

## System Architecture

```text
React + TypeScript SPA (Vite / Nginx)
        │  HTTPS / JSON (Axios + Bearer JWT)
        ▼
Express.js REST API (TypeScript)
  ├── Helmet, Multi-Origin CORS, Rate Limiters
  ├── Zod Request Validation & Centralized Error Handler
  ├── JWT Auth & RBAC Middleware (Workspace Isolation)
  ├── Services:
  │     ├── AI Studio (Groq Provider + Fallback + AIUsageLog)
  │     ├── Approvals & WorkflowHistory State Machine
  │     ├── Persistent node-cron Queue + Retry + Timezone
  │     ├── Integrations (AES-256-GCM Tokens, LinkedIn, WordPress)
  │     └── Analytics, Intelligence & Weekly Reports
  └── Mongoose ODM ──► MongoDB / MongoDB Atlas
```

---

## Database Schema Overview

- **`Workspace` & `User`**: Multi-tenant workspace boundaries and bcrypt-hashed users with RBAC roles.
- **`BrandProfile`**: Brand DNA fields, prohibited hashtags, and words to avoid.
- **`Campaign` & `Content`**: Campaign briefs, multi-platform assets, workflow statuses, external post IDs/URLs.
- **`Approval` & `WorkflowHistory`**: Versioned approval records and immutable lifecycle audit trail.
- **`ScheduledPost` & `Notification`**: UTC-normalized scheduled jobs with atomic locks/retries and user alerts.
- **`ConnectedIntegration` & `PublishingRecord`**: AES-256-GCM encrypted credentials and external publication records.
- **`Analytics` (`AnalyticsSnapshot`), `AIUsageLog`, `WeeklyReport`**: Persisted analytics snapshots, AI request/token/cost logs, and generated weekly reports.

---

## Role-Based Access Control

| Role | Capabilities |
| :--- | :--- |
| `ADMIN` | Full workspace access, Brand DNA CRUD, delete content/campaigns, approve/reject, schedule, publish, manage LinkedIn & WordPress integrations, generate weekly reports |
| `MARKETING_MANAGER` | Brand DNA CRUD, review/approve/reject/request revisions (excluding self-authored), schedule/reschedule/cancel, publish, manage integrations, generate weekly reports |
| `CONTENT_CREATOR` | Brand DNA create/read/update, generate AI campaigns/content, edit drafts & rejected content, submit/resubmit for approval |

---

## Environment Setup

Copy `.env.example` to `backend/.env` and `frontend/.env`, then configure values:

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NODE_ENV`, `PORT` | Backend | Environment (`development`/`production`) and HTTP port (`5000`) |
| `MONGO_URI`, `MONGO_URI_TEST` | Backend | MongoDB connection strings (main + isolated Jest test DB) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Backend | JWT signing secret (`>= 16` chars) and expiration |
| `INTEGRATION_ENCRYPTION_KEY` | Backend | Secret (`>= 16` chars) for AES-256-GCM credential encryption |
| `CLIENT_URL`, `FRONTEND_URL`, `BACKEND_URL` | Backend | Allowed CORS origins and OAuth callback base URL |
| `GROQ_API_KEY`, `GROQ_MODEL`, `AI_FALLBACK_MODE` | Backend | Groq API key, model name, and fallback toggle |
| `AI_COST_PER_1K_INPUT_TOKENS`, `AI_COST_PER_1K_OUTPUT_TOKENS` | Backend | Optional USD pricing rates (cost remains uncalculated if omitted) |
| `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI` | Backend | LinkedIn Developer App OAuth credentials |
| `ALLOW_INSECURE_WP_HTTP` | Backend | Keep `false` in production (enforces HTTPS WordPress URLs) |
| `VITE_API_BASE_URL` | Frontend | Backend API base URL (`http://localhost:5000/api`) |

---

## Installation & Local Development

```bash
# 1. Backend setup
cd backend
npm install
npm run seed   # Optional: seeds Apex Digital Studio + demo Admin/Manager/Creator
npm run dev    # Starts Express + node-cron on http://localhost:5000

# 2. Frontend setup (new terminal)
cd frontend
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

---

## Publishing Integrations Setup

### LinkedIn Developer App
1. Create an app in the LinkedIn Developer Portal and add **Share on LinkedIn** (`w_member_social`) and **Sign In with LinkedIn using OpenID Connect** (`openid`, `profile`).
2. Register redirect URI: `http://localhost:5000/api/integrations/linkedin/callback` (or your Render URL).
3. Add `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET` to `backend/.env`.

### WordPress Application Passwords
1. In your HTTPS WordPress site (`/wp-admin`), open **Users → Profile → Application Passwords**.
2. Create an Application Password for `MARKFLOW AI` and configure it in **Settings → WordPress Integration**.

---

## Docker Instructions

```bash
# Build and start MongoDB, Backend, and Frontend (Nginx)
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend Health Check: `http://localhost:5000/api/health`

---

## Jenkins CI/CD Pipeline

MARKFLOW AI includes a cross-platform Declarative [Jenkinsfile](Jenkinsfile) supporting:
- GitHub push/PR checkout and repository validation
- Backend `npm ci`, TypeScript compilation (`npm run build`), and Jest CI execution (`npm run test:ci`) with preserved JSON reports (`backend/reports/jest-report.json`)
- Frontend `npm ci` and Vite production build (`npm run build`)
- Commit-tagged Docker image builds reusing `backend/Dockerfile` and `frontend/Dockerfile` (without pushing or overwriting production containers)
- Opt-in Render/Vercel deploy hooks (`TRIGGER_DEPLOY_HOOKS=false` by default to prevent duplicate deployments alongside native GitHub auto-deploy)

See [docs/JENKINS_CICD.md](docs/JENKINS_CICD.md) for Windows setup, GitHub webhook setup, and credential configuration.

---

## Testing Instructions

```bash
# Run all Day 1–5 Jest + Supertest suites (uses MONGO_URI_TEST; mocks external Groq/LinkedIn/WordPress HTTP)
cd backend
npm test

# Type-check & build both projects
cd backend && npm run build
cd frontend && npm run build
```

---

## Deployment Instructions
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step instructions covering **Vercel** (frontend), **Render** (backend), **MongoDB Atlas**, and production LinkedIn/WordPress configuration.

---

## API Documentation
Full endpoint reference is maintained in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

---

## Known Limitations & Future Improvements
- **External Credentials**: Real LinkedIn and WordPress publication requires configuring valid OAuth app credentials and an HTTPS WordPress site; automated tests mock external HTTP calls.
- **LinkedIn Engagement Metrics**: Standard OpenID Connect + Share on LinkedIn permissions do not expose member post impressions/engagement unless LinkedIn approves restricted Member Analytics API products; MARKFLOW AI reports these metrics as unavailable when unpermitted rather than fabricating data.
- **WordPress SEO Plugin Meta**: Maps standard REST API post fields (`title`, `content`, `excerpt`, `slug`, `tags`) without writing proprietary Yoast/RankMath meta unless custom REST meta registration is enabled on the target site.
- **Future Improvements**: Company Page (`w_organization_social`) support, Instagram/Facebook Graph API publishers, and per-route Redis-backed distributed rate limiting.
