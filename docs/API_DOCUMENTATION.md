# MARKFLOW AI — Complete API Documentation (Days 1–5)

Base URL: `http://localhost:5000/api` (or `https://<backend-domain>/api`)

All protected routes require `Authorization: Bearer <jwt_token>`.

## Standard Response Envelope
- **Success**: `{ "success": true, "message": "...", "data": { ... } }`
- **Error**: `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }`

---

## 1. Health & Auth
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Application, API, and MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Register user + create workspace; returns JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials; returns JWT |
| `POST` | `/api/auth/logout` | Authenticated | Stateless logout acknowledgement |
| `GET` | `/api/auth/me` | Authenticated | Current user and workspace configuration |
| `GET` | `/api/auth/admin-check` | `ADMIN` | Verifies admin RBAC enforcement |

## 2. Brand DNA
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/brands` | Authenticated | List workspace brand profiles |
| `GET` | `/api/brands/:id` | Authenticated | Get single brand profile |
| `POST` | `/api/brands` | `ADMIN`, `MARKETING_MANAGER`, `CONTENT_CREATOR` | Create Brand DNA profile |
| `PUT` | `/api/brands/:id` | `ADMIN`, `MARKETING_MANAGER`, `CONTENT_CREATOR` | Update Brand DNA profile |
| `DELETE` | `/api/brands/:id` | `ADMIN`, `MARKETING_MANAGER` | Delete Brand DNA profile |

## 3. Campaigns & AI Studio
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/campaigns` | Authenticated | List workspace campaigns |
| `GET` | `/api/campaigns/:id` | Authenticated | Get single campaign |
| `POST` | `/api/campaigns` | `ADMIN`, `MARKETING_MANAGER`, `CONTENT_CREATOR` | Create campaign |
| `PUT` | `/api/campaigns/:id` | `ADMIN`, `MARKETING_MANAGER`, `CONTENT_CREATOR` | Update campaign |
| `DELETE` | `/api/campaigns/:id` | `ADMIN`, `MARKETING_MANAGER` | Delete campaign |
| `POST` | `/api/ai/campaign/generate` | Creator / Manager / Admin | Generate Brand-DNA campaign strategy (Groq + fallback) |
| `POST` | `/api/ai/social/generate` | Creator / Manager / Admin | Generate LinkedIn / Instagram / Facebook post |
| `POST` | `/api/ai/blog/generate` | Creator / Manager / Admin | Generate SEO blog article or regenerate a section |
| `POST` | `/api/ai/repurpose` | Creator / Manager / Admin | Repurpose brief/blog across channels |
| `POST` | `/api/ai/hashtags` | Creator / Manager / Admin | Suggest Broad, Niche, and Brand-Specific hashtags |
| `POST` | `/api/ai/seo/analyze` | Creator / Manager / Admin | Audit SEO title, meta, keywords, headings, links |
| `POST` | `/api/ai/readability/analyze` | Creator / Manager / Admin | Deterministic readability metrics |
| `POST` | `/api/ai/localize` | Creator / Manager / Admin | Localize copy to English, Tamil, or Hindi |
| `POST` | `/api/ai/comment-reply` | Creator / Manager / Admin | Manual comment reply suggestion using Brand DNA |
| `GET` | `/api/ai/usage` | Authenticated | AI usage logs, token totals, feature/user breakdown |

## 4. Content & Approvals
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/content` | Authenticated | List workspace content (`?campaignId=&platform=&status=`) |
| `GET` | `/api/content/:id` | Authenticated | Get single content record |
| `GET` | `/api/content/:id/workflow` | Authenticated | Content details, approval history, audit log, schedules, publish records |
| `POST` | `/api/content` | Creator / Manager / Admin | Save new `DRAFT` content |
| `PUT` | `/api/content/:id` | Creator / Manager / Admin | Edit draft/rejected content (editing approved invalidates approval) |
| `DELETE` | `/api/content/:id` | `ADMIN`, `MARKETING_MANAGER` | Delete content item |
| `POST` | `/api/approvals/submit/:contentId` | Creator / Manager / Admin | Submit draft for editorial review |
| `GET` | `/api/approvals/pending` | Authenticated | List pending approval requests |
| `GET` | `/api/approvals/history` | Authenticated | Historical approval records & workflow audit log |
| `GET` | `/api/approvals/:approvalId` | Authenticated | Approval detail view |
| `POST` | `/api/approvals/:approvalId/approve` | `ADMIN`, `MARKETING_MANAGER` | Approve (blocks self-approval, atomic lock) |
| `POST` | `/api/approvals/:approvalId/reject` | `ADMIN`, `MARKETING_MANAGER` | Reject with mandatory feedback |
| `POST` | `/api/approvals/:approvalId/request-revision` | `ADMIN`, `MARKETING_MANAGER` | Request revisions with mandatory feedback |
| `POST` | `/api/approvals/:approvalId/resubmit` | Creator / Manager / Admin | Resubmit revised content |

## 5. Scheduling, Calendar, Integrations & Publishing
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/calendar` | Authenticated | Unified workspace calendar events & filters |
| `GET` | `/api/schedule` | Authenticated | List scheduled jobs |
| `POST` | `/api/schedule` | `ADMIN`, `MARKETING_MANAGER` | Schedule approved content with timezone & destination |
| `PATCH` | `/api/schedule/:id/reschedule` | `ADMIN`, `MARKETING_MANAGER` | Reschedule slot |
| `PATCH` | `/api/schedule/:id/cancel` | `ADMIN`, `MARKETING_MANAGER` | Cancel scheduled job |
| `POST` | `/api/schedule/process-due` | `ADMIN`, `MARKETING_MANAGER` | Trigger due-job queue processor |
| `GET` | `/api/integrations` | Authenticated | List workspace integration statuses (tokens omitted) |
| `GET` | `/api/integrations/linkedin/connect` | `ADMIN`, `MARKETING_MANAGER` | Generate signed LinkedIn OAuth URL |
| `GET` | `/api/integrations/linkedin/callback` | Public (Signed OAuth State) | Handle LinkedIn OAuth code exchange & store encrypted tokens |
| `POST` | `/api/integrations/linkedin/test` | `ADMIN`, `MARKETING_MANAGER` | Validate stored LinkedIn token |
| `POST` | `/api/integrations/wordpress/test` | `ADMIN`, `MARKETING_MANAGER` | Test WordPress HTTPS site + App Password |
| `POST` | `/api/integrations/wordpress/connect` | `ADMIN`, `MARKETING_MANAGER` | Save encrypted WordPress credentials |
| `POST` | `/api/integrations/wordpress/test-saved` | `ADMIN`, `MARKETING_MANAGER` | Re-validate saved WordPress connection |
| `DELETE` | `/api/integrations/:provider` | `ADMIN`, `MARKETING_MANAGER` | Disconnect `LINKEDIN` or `WORDPRESS` & purge secrets |
| `POST` | `/api/publish` | `ADMIN`, `MARKETING_MANAGER` | Publish approved content immediately to destination |
| `GET` | `/api/publish/records` | Authenticated | List external publishing records |

## 6. Analytics, Weekly Reports & Notifications
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/overview` | Authenticated | Overview, campaign, and platform analytics (`?startDate=&endDate=&campaignId=&platform=&status=`) |
| `GET` | `/api/analytics/intelligence` | Authenticated | Turnaround time, failure trends, incomplete schedules, top campaigns |
| `POST` | `/api/analytics/sync-external` | `ADMIN`, `MARKETING_MANAGER` | Sync permitted LinkedIn/WordPress external data |
| `POST` | `/api/reports/weekly` | `ADMIN`, `MARKETING_MANAGER` | Generate AI-summarized weekly report from verified DB metrics |
| `GET` | `/api/reports/weekly` | Authenticated | List saved weekly reports |
| `GET` | `/api/reports/weekly/:id` | Authenticated | Get single weekly report |
| `GET` | `/api/notifications` | Authenticated | List user notifications & unread count |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark single notification read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all notifications read |
