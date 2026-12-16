# MARKFLOW AI — Day 2 Implementation Map

> Created during Phase 1 inspection before modifying any application files.

## 1. Existing Frontend UI & Design System Inventory

### Design System (Preserved Strictly)
- **Palette** ([tailwind.config.ts](file:///d:/nectar/frontend/tailwind.config.ts)): `white` (`#FFFFFF`), `ivory` (`#FAF9F7`), `sand` (`#F4F1EC`), `peach` (`#FDF3EB`), `apricot` (`#F8DEC9`), `hairline` (`#EAE6E1`), `ink` (`#18181B` / `#0F0F12`), `terracotta` (`#D15B28` / `#B84A1C`).
- **Typography** ([index.html](file:///d:/nectar/frontend/index.html)): `Playfair Display` (serif headings & KPI figures), `Plus Jakarta Sans` (body & UI), `JetBrains Mono` (monospace identifiers).
- **Layout Shell** ([AppLayout.tsx](file:///d:/nectar/frontend/src/components/layout/AppLayout.tsx), [Sidebar.tsx](file:///d:/nectar/frontend/src/components/layout/Sidebar.tsx), [Topbar.tsx](file:///d:/nectar/frontend/src/components/layout/Topbar.tsx)): Fixed 256px ivory sidebar (`7` navigation links), 64px white topbar with serif page title, user role badge, and sign-out action.

### Existing Reusable UI Components (`frontend/src/components/common/`)
- `Alert.tsx` (`error`, `success`, `info`)
- `Badge.tsx` (`default`, `accent`, `success`, `warning`, `danger`)
- `BrandMark.tsx`
- `Button.tsx` (`primary`, `accent`, `secondary`, `ghost`, `danger`, `sm`/`md`/`lg`, `isLoading`)
- `Card.tsx` (rounded-2xl white surface with `border-hairline`)
- `EmptyState.tsx`
- `Input.tsx`
- `TagInput.tsx`
- `Textarea.tsx`

### Existing Pages & Day 2 Mapping

| Existing Page | Current State | Reusable Components | Required Day 2 Backend & API Integration | Missing Functionality to Implement |
| :--- | :--- | :--- | :--- | :--- |
| [LandingPage.tsx](file:///d:/nectar/frontend/src/pages/LandingPage.tsx) | Complete Day 1 public marketing page | `BrandMark`, `Button` | None (unchanged) | None — preserve as-is |
| [LoginPage.tsx](file:///d:/nectar/frontend/src/pages/auth/LoginPage.tsx) & [RegisterPage.tsx](file:///d:/nectar/frontend/src/pages/auth/RegisterPage.tsx) | Complete Day 1 auth pages | `Card`, `Input`, `Button`, `Alert`, `BrandMark` | Existing `/api/auth/*` | None — preserve as-is |
| [BrandDnaPage.tsx](file:///d:/nectar/frontend/src/pages/brand/BrandDnaPage.tsx) | Complete Day 1 Brand DNA CRUD | `Card`, `Button`, `Badge`, `BrandDnaForm`, `Alert` | Existing `/api/brands/*` | Reuse `listBrandsRequest()` in Campaign/AI studio |
| [DashboardPage.tsx](file:///d:/nectar/frontend/src/pages/dashboard/DashboardPage.tsx) | Live Brand count; sample Campaign & Content cards | `StatCard`, `ContentStatusChart`, `RecentActivityList`, `Card`, `Button` | `GET /api/campaigns`, `GET /api/content` | Populate Total Campaigns, Content Created, Content Status Overview, and Recent Activity with live MongoDB data |
| [CampaignsPage.tsx](file:///d:/nectar/frontend/src/pages/campaigns/CampaignsPage.tsx) | Placeholder `EmptyState` ("Scheduled for Day 2") | `AppLayout`, `Card`, `Button`, `Input`, `Textarea`, `TagInput`, `Badge`, `Alert` | `POST /api/ai/campaign/generate`, `/api/campaigns/*`, `POST /api/ai/social/generate`, `POST /api/ai/blog/generate`, `POST /api/ai/repurpose`, `POST /api/ai/hashtags`, `POST /api/ai/seo/analyze`, `POST /api/ai/readability/analyze`, `POST /api/ai/localize`, `/api/content/*` | Connect the 5 Day 2 AI Marketing Studio workflows inside `/campaigns` using existing design primitives (Campaign Generator, Social Composer, Blog Writer, Repurposing Engine, Intelligence Tools) |
| [ApprovalsPage.tsx](file:///d:/nectar/frontend/src/pages/approvals/ApprovalsPage.tsx) | Day 3 placeholder | `EmptyState` | Out of scope for Day 2 | Preserve placeholder |
| [CalendarPage.tsx](file:///d:/nectar/frontend/src/pages/calendar/CalendarPage.tsx) | Day 4 placeholder | `EmptyState` | Out of scope for Day 2 | Preserve placeholder |
| [AnalyticsPage.tsx](file:///d:/nectar/frontend/src/pages/analytics/AnalyticsPage.tsx) | Day 5 placeholder | `EmptyState` | Out of scope for Day 2 | Preserve placeholder |
| [SettingsPage.tsx](file:///d:/nectar/frontend/src/pages/settings/SettingsPage.tsx) | Live account, workspace, RBAC, `/api/health` | `Card`, `Badge` | Existing `/api/health` | Preserve as-is |

## 2. Existing Backend & Database Inventory

### Existing Models
- [Workspace.ts](file:///d:/nectar/backend/src/models/Workspace.ts), [User.ts](file:///d:/nectar/backend/src/models/User.ts), [BrandProfile.ts](file:///d:/nectar/backend/src/models/BrandProfile.ts): Full Day 1 implementations.
- [Campaign.ts](file:///d:/nectar/backend/src/models/Campaign.ts): Foundation schema (`workspaceId`, `brandProfileId`, `createdBy`, `title`, `objective`, `status`). Needs extension for Day 2 campaign brief inputs (`productOrService`, `targetAudience`, `description`, `mainMessage`, `preferredPlatforms`, `tone`, `callToAction`, `keywords`) and generated AI fields (`concept`, `headline`, `mainMarketingMessage`, `audienceInsights`, `contentAngles`, `suggestedCta`, `generatedKeywords`, `aiProvider`, `aiModel`).
- [Content.ts](file:///d:/nectar/backend/src/models/Content.ts): Foundation schema (`workspaceId`, `campaignId`, `brandProfileId`, `authorId`, `platform`, `title`, `body`, `status`). Needs `FACEBOOK` added to `platform` enum alongside `LINKEDIN`, `TWITTER`, `INSTAGRAM`, `BLOG` (plus `PROMO` for short promotional copy from repurposing), and optional metadata fields (`contentType`, `seoTitle`, `metaDescription`, `introduction`, `headings`, `conclusion`, `cta`, `keywords`, `tags`, `hashtags`, `language`, `aiProvider`, `aiModel`).

### Existing Environment Variables
- `backend/.env` and `.env.example` already define `GROQ_API_KEY`, `GROQ_MODEL=llama-3.3-70b-versatile`, and `AI_FALLBACK_MODE=true`.
- `backend/src/config/env.ts` does not yet expose `groqApiKey`, `groqModel`, `aiFallbackMode`, or `aiRequestTimeoutMs`.
