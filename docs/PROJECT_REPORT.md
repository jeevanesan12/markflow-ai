# MARKFLOW AI — Comprehensive Project Report

> **"One brief. Every channel. One intelligent workflow."**  
> **Category:** Multi-Tenant AI Marketing & Social Media Content Automation SaaS  
> **Architecture:** Decoupled React + TypeScript Frontend · Express + TypeScript REST API · MongoDB / Mongoose ODM · Groq AI + Deterministic Fallback · Jenkins CI/CD & Docker

---

## 1. Executive Summary

**MARKFLOW AI** is an end-to-end, workspace-isolated Marketing Automation SaaS platform designed for digital marketing agencies, in-house marketing teams, content creators, and businesses managing multiple brand identities.

Built incrementally across five structured engineering milestones plus CI/CD hardening, the platform replaces fragmented content workflows with a single governed pipeline:

1. **Brand DNA Governance** — structured 12-field brand profiles (tone, style, audience, products, preferred/prohibited hashtags, words to avoid) injected into every AI prompt and filtered on output.
2. **AI Marketing Studio** — Groq LLM generation (`openai/gpt-oss-120b`) with transparent deterministic fallback, generating campaign strategies, channel-native social copy (LinkedIn, Instagram, Facebook), full SEO blogs with per-section regeneration, one-click Campaign DNA Repurposing, hashtag assistants, SEO/readability analysis, and English/Tamil/Hindi localization.
3. **Editorial Approval Workflow** — strict backend-enforced lifecycle (`DRAFT -> IN_REVIEW -> APPROVED -> SCHEDULED -> PUBLISHED`, plus `REJECTED`, `REVISION_REQUESTED`, `FAILED`, `CANCELLED`) with atomic locking, self-approval prevention, approval invalidation on post-approval edits, and immutable `WorkflowHistory` logs.
4. **Persistent Calendar & `node-cron` Scheduler** — UTC-normalized scheduling with IANA timezone support, atomic job claiming, exponential-backoff retries, and in-app notifications.
5. **Real External Integrations & Analytics** — LinkedIn OAuth 2.0 (CSRF-signed `state`) + REST Posts API and WordPress REST API v2 (HTTPS + Application Passwords) protected with AES-256-GCM credential encryption, paired with real MongoDB Analytics, `AIUsageLog` token tracking, Campaign Intelligence, and AI-assisted Weekly Performance Reports.

---

## 2. Problem Statement & Solution

### Problem
Modern marketing teams juggle disconnected tools to store brand guidelines, prompt generic AI tools, adapt copy manually per platform, chase Slack/email approvals, schedule posts across timezones, publish externally, and assemble performance reports—leading to off-brand messaging, accidental unapproved posts, duplicate publishing, and fabricated or fragmented reporting.

### MARKFLOW AI Solution
| Pain Point | MARKFLOW AI Architecture |
| :--- | :--- |
| Generic, off-brand AI copy | Centralized **Brand DNA Engine** enforces brand voice and strips prohibited words/hashtags server-side |
| Rewriting briefs manually per network | **Campaign DNA Repurposing Engine** adapts one brief/blog into distinct LinkedIn, Instagram, Facebook, Promo, Hashtag, and CTA outputs |
| Risk of publishing unreviewed drafts | **Role-Based Approval Engine** enforces `ADMIN`, `MARKETING_MANAGER`, and `CONTENT_CREATOR` rules at API/service level |
| Fragile in-memory timers | **Persistent MongoDB Queue + `node-cron`** claims due jobs atomically every 30s and retries transient errors with backoff |
| Plaintext social/CMS tokens | **AES-256-GCM Encryption Service** (`v1:<iv>:<authTag>:<cipher>`) protects tokens/passwords at rest and excludes secrets from responses |
| Inflated / fake analytics | **Grounded Analytics & `AIUsageLog`** computes metrics strictly from persisted database records and marks unpermitted external metrics `UNAVAILABLE` |

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router v6, Axios, Recharts, Lucide React |
| **Backend** | Node.js (v24 / Docker `node:22-alpine`), Express 4, TypeScript 5.7, Zod, Mongoose ODM v8.9, `node-cron`, Helmet, CORS, bcryptjs, JWT |
| **Database** | MongoDB / MongoDB Atlas (`markflow_ai` production/dev, `markflow_ai_test` isolated test DB) |
| **AI Provider** | Groq Chat Completions API (`openai/gpt-oss-120b` default) + Deterministic Fallback Provider |
| **External APIs** | LinkedIn OAuth 2.0 & `POST https://api.linkedin.com/rest/posts`, WordPress REST API v2 (`/wp-json/wp/v2/posts`) |
| **Testing & DevOps** | Jest 29, `ts-jest`, Supertest, Docker (multi-stage Alpine + Nginx), Docker Compose, Jenkins Declarative CI/CD, Vercel + Render |

---

## 4. System Architecture

```text
+-------------------------------------------------------------------+
|                   React 18 + TypeScript SPA (Vite)                |
|  AuthContext · ProtectedRoute · Warm Editorial UI · Recharts      |
+---------------------------------+---------------------------------+
                                  | HTTPS / JSON (Axios + Bearer JWT)
                                  v
+-------------------------------------------------------------------+
|                   Express.js REST API (TypeScript)                |
|  Helmet · Multi-Origin CORS · Sliding Rate Limiters · Zod Guards  |
|  JWT Auth Middleware · RBAC Guards · Centralized Error Handler    |
+-------+------------------+------------------+---------------------+
        |                  |                  |
        v                  v                  v
+---------------+  +---------------+  +-----------------------------+
| AI Studio     |  | Workflow &    |  | Publishing & Analytics      |
| - Groq API    |  | Scheduler     |  | - AES-256-GCM Token Service |
| - Fallback    |  | - Approvals   |  | - LinkedIn OAuth & Posts    |
| - Brand DNA   |  | - node-cron   |  | - WordPress REST HTTPS      |
| - AIUsageLog  |  | - Notifications| | - Overview & Weekly Reports |
+-------+-------+  +-------+-------+  +--------------+--------------+
        |                  |                         |
        +------------------+-------------------------+
                           v
+-------------------------------------------------------------------+
|                 MongoDB / MongoDB Atlas (15 Models)               |
+-------------------------------------------------------------------+
```

### Multi-Tenant Isolation & Security Architecture
- Every user belongs to an isolated `Workspace` (`workspaceId` attached to `req.user` after JWT verification).
- Every domain query filters strictly by `{ workspaceId: req.user.workspaceId }`; cross-workspace IDs return `404`/`403` without leaking existence.
- Passwords are hashed with `bcryptjs` pre-save hooks and hidden via `select: false`.
- Production error handling suppresses internal stack traces and raw errors when `NODE_ENV=production`.
- Rate limiters protect `/api/auth`, `/api/ai`, and `/api` routes behind proxy-aware `app.set("trust proxy", 1)`.

---

## 5. Role-Based Access Control (RBAC)

| Role | Backend-Enforced Permissions |
| :--- | :--- |
| **`ADMIN`** | Full workspace access, Brand DNA CRUD (including delete), campaign/content CRUD & delete, review/approve/reject/revision, schedule/reschedule/cancel, publish immediately, connect/disconnect LinkedIn & WordPress, generate weekly reports |
| **`MARKETING_MANAGER`** | Brand DNA create/read/update, campaign/content management, review & approve/reject/request revisions (cannot approve own content), schedule/reschedule/cancel, publish immediately, manage integrations, generate weekly reports |
| **`CONTENT_CREATOR`** | Brand DNA create/read/update, run AI generators, edit draft & rejected content, submit & resubmit content for approval (cannot self-approve, delete campaigns/content/brands, schedule posts, manage integrations, or generate weekly reports) |

---

## 6. Database Design (15 Mongoose Models)

| Model | Purpose & Key Relationships |
| :--- | :--- |
| **`Workspace`** | Top-level tenant boundary (`name`, `slug`, `ownerId`) |
| **`User`** | Workspace-scoped account (`email`, bcrypt `password` `select: false`, `role`, `workspaceId`) |
| **`BrandProfile`** | 12-field Brand DNA (`brandName`, `industry`, `tone`, `writingStyle`, `preferredHashtags`, `prohibitedHashtags`, `wordsToAvoid`) |
| **`Campaign`** | Campaign strategy brief, AI outputs (`concept`, `headline`, `contentAngles`), linked to `Workspace` & `BrandProfile` |
| **`Content`** | Multi-platform posts & blogs (`status`, `platform`, `body`, `blogSections`, `externalPostId`, `externalPostUrl`) |
| **`Approval`** | Versioned review record (`contentId`, `submittedBy`, `reviewerId`, `status`, `feedback`) |
| **`WorkflowHistory`** | Immutable audit trail of every lifecycle transition (`DRAFT_CREATED`, `SUBMITTED`, `APPROVED`, `REJECTED`, `SCHEDULED`, `PUBLISHED`, `FAILED`, etc.) |
| **`ScheduledPost`** | Persistent UTC queue item (`scheduledAt`, `timezone`, `status`, `attempts`, `nextRetryAt`, `idempotencyKey`) |
| **`Notification`** | In-app workspace/user alerts for submissions, approvals, rejections, scheduling, and publish outcomes |
| **`ConnectedIntegration`** | Encrypted external provider connections (`LINKEDIN`, `WORDPRESS`, `encryptedAccessToken`, `encryptedApplicationPassword`) |
| **`PublishingRecord`** | External publication audit (`provider`, `externalPostId`, `externalPostUrl`, `publishingStatus`, `attemptCount`) |
| **`SocialAccount`** | Workspace social channel metadata schema |
| **`Analytics`** (`AnalyticsSnapshot`) | Persisted analytics snapshots (`impressions`, `reach`, `likes`, `comments`, `shares`, `clicks`, `source`) |
| **`AIUsageLog`** | Records provider, model, feature, real prompt/completion/total tokens, optional cost, status, and error codes |
| **`WeeklyReport`** | Persisted AI-assisted weekly summaries paired with verified calculated DB metrics |

---

## 7. Backend API Architecture (14 Route Groups)

| Prefix | Route File | Core Capabilities |
| :--- | :--- | :--- |
| `/api/health` | `health.routes.ts` | Application health, API availability, and MongoDB connection status |
| `/api/auth` | `auth.routes.ts` | Register, login, logout, current session profile (`/me`) |
| `/api/brands` | `brand.routes.ts` | Workspace-isolated Brand DNA CRUD |
| `/api/campaigns` | `campaign.routes.ts` | Campaign CRUD and AI strategy storage |
| `/api/content` | `content.routes.ts` | Social/blog content persistence with post-approval edit invalidation |
| `/api/ai` | `ai.routes.ts` | Campaign, social, blog, repurpose, hashtags, SEO, readability, localization, manual reply assistant, AI usage |
| `/api/approvals` | `approval.routes.ts` | Submit, pending queue, history, approve, reject (feedback required), request revision, resubmit |
| `/api/schedule` | `schedule.routes.ts` | Schedule approved content, reschedule, cancel, manual worker tick |
| `/api/calendar` | `calendar.routes.ts` | Filtered Daily/Weekly/Monthly calendar events with user timezone support |
| `/api/notifications` | `notification.routes.ts` | Unread counts, notification feed, mark read / mark all read |
| `/api/integrations` | `integration.routes.ts` | LinkedIn OAuth 2.0 start/callback/disconnect; WordPress test/save/disconnect |
| `/api/publish` | `publish.routes.ts` | Immediate approved publishing & publishing history records |
| `/api/analytics` | `analytics.routes.ts` | Real DB overview metrics, Campaign Intelligence, external metrics sync |
| `/api/reports` | `report.routes.ts` | Grounded AI Weekly Report generation, listing, and detail view |

---

## 8. Frontend Architecture & Design System (10 Pages)

- **Design Language:** Warm editorial SaaS theme built in [tailwind.config.ts](tailwind.config.ts) (`ivory #FAF9F7`, `peach #FDF3EB`, `sand #F4F1EC`, `terracotta #D15B28`, `ink #18181B`, `hairline #EAE6E1`) pairing **Playfair Display** display headings with **Plus Jakarta Sans** UI typography and **JetBrains Mono** technical labels.
- **Pages Implemented:**
  1. `LandingPage.tsx` — Public product showcase and navigation entry.
  2. `LoginPage.tsx` & `RegisterPage.tsx` — Role-aware workspace onboarding and JWT session login.
  3. `DashboardPage.tsx` — Workspace KPI cards, content status visualization (`ContentStatusChart`), recent activity feed, and quick actions.
  4. `BrandDnaPage.tsx` — Full 12-field Brand DNA profile editor and compliance rules.
  5. `CampaignsPage.tsx` — Tabbed AI Marketing Studio (`CampaignStudioTab`, `SocialStudioTab`, `BlogWriterTab`, `RepurposeStudioTab`, `IntelligenceStudioTab`, `SavedContentTab`) with workflow actions (`ContentWorkflowPanel`) and live `AiProviderBadge`.
  6. `ApprovalsPage.tsx` — Manager/Admin review queue, mandatory rejection feedback, revision requests, and `WorkflowHistory`.
  7. `CalendarPage.tsx` — Daily/Weekly/Monthly views, platform/campaign/status filters, IANA timezone scheduling, rescheduling, cancellation, and external publish links.
  8. `AnalyticsPage.tsx` — 5 tabs: Overview & Platforms, Campaign Intelligence, AI Usage & Cost, Weekly Reports (with Markdown export), and Manual Comment Reply Assistant.
  9. `SettingsPage.tsx` — LinkedIn OAuth 2.0 connection card and HTTPS WordPress Application Password setup/test card.

---

## 9. DevOps, Docker & Jenkins CI/CD Pipeline

- **Containerization:**
  - `backend/Dockerfile`: Multi-stage `node:22-alpine` (`npm ci`, `tsc`, `npm ci --omit=dev`, `dist/server.js`, healthcheck).
  - `frontend/Dockerfile`: Multi-stage `node:22-alpine` (`tsc -b && vite build`) → `nginx:1.27-alpine` with SPA fallback routing (`nginx.conf`).
  - `docker-compose.yml`: Orchestrates `mongodb` (`mongo:7.0` + persistent volume), `backend`, and `frontend`.
- **Jenkins Declarative Pipeline (`Jenkinsfile`):**
  - Cross-platform Windows (`bat` + dynamic `LocalSystem` Docker CLI `PATH` detection) & Linux (`sh`) stages: `Checkout` -> `Environment Validation` -> `Backend Install` -> `Backend Build` -> `Backend Tests` (`npm run test:ci`, preserving `reports/jest-report.json`) -> `Frontend Install` -> `Frontend Build` -> `Docker Build` -> optional `Deploy (Opt-In Hook)` -> `Pipeline Summary`.
  - Prevents duplicate cloud deploys alongside native Vercel/Render GitHub auto-deploys (`TRIGGER_DEPLOY_HOOKS=false` by default).

---

## 10. Verification & Test Results

| Verification Check | Observed Result | Scope & Notes |
| :--- | :--- | :--- |
| **Backend TypeScript (`npm run build`)** | **Passed** (`exit 0`) | Full strict `tsc` compilation across `backend/src` |
| **Frontend Build (`npm run build`)** | **Passed** (`tsc -b && vite build`) | 2,113 modules bundled cleanly into `frontend/dist` |
| **Automated Suite (`npm test` / `npm run test:ci`)** | **9/9 Suites · 35/35 Tests Passed** | Auth, Brand DNA, Content, AI, Approvals, Scheduling, Integrations, Analytics, Health (external HTTP calls mocked in tests) |
| **Live Groq AI Verification** | **Passed (`openai/gpt-oss-120b`)** | Verified live `/api/ai/campaign/generate`, `/api/ai/blog/generate`, and real token logging in `/api/ai/usage` |
| **Docker Image Builds & Compose Config** | **Passed (`exit 0`)** | Built `markflow-ai-backend` and `markflow-ai-frontend`; `docker compose config -q` valid |
| **Git Secret Hygiene** | **Verified Clean** | `.gitignore` & `.dockerignore` exclude `.env*`, `node_modules`, `dist`, `reports`, `.jest-cache`, and `*.pem`/`*.key` |
| **External Live Account Publishing** | **Mock-Verified; Live Pending Credentials** | Requires configuring live LinkedIn Developer App / HTTPS WordPress credentials in production/settings |

---

## 11. Known Limitations & Future Roadmap

1. **External Platform Credentials:** Live LinkedIn OAuth/posting and WordPress publishing require target account credentials; default LinkedIn scopes (`openid`, `profile`, `w_member_social`) do not expose engagement metrics (reported honestly as `UNAVAILABLE`).
2. **In-Memory Rate Limiting:** Current `Map`-based rate limiters suit single-instance deployments; horizontal multi-instance scaling would benefit from Redis-backed rate limiting.
3. **Future Enhancements:** LinkedIn Company Pages (`w_organization_social`), direct Meta Graph API (Instagram/Facebook) publishers, frontend bundle chunk splitting, and Playwright E2E browser test coverage.
