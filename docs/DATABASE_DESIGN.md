# MARKFLOW AI — Database Design

## 1. Core Entity Relationships

```text
Workspace (1) ────< (N) User
Workspace (1) ────< (N) BrandProfile
Workspace (1) ────< (N) Campaign
Workspace (1) ────< (N) SocialAccount
BrandProfile (1) ─< (N) Campaign
Campaign (1) ─────< (N) Content
Content (1) ──────< (N) Approval
Content (1) ──────< (N) ScheduledPost
Campaign (1) ─────< (N) Analytics
```

## 2. Day 1 Fully Implemented Models

### `Workspace`
- `name` (String, required, trimmed)
- `slug` (String, required, unique, lowercase)
- `plan` (Enum: `FREE`, `PRO`, `ENTERPRISE`, default `FREE`)
- `ownerId` (ObjectId -> `User`, optional on initial bootstrap then assigned)
- `settings` (`defaultTimezone`, `requireApprovalBeforePublish`)
- Timestamps & index on `slug`

### `User`
- `firstName`, `lastName` (String, required)
- `email` (String, required, unique, lowercase)
- `password` (String, required, `select: false`, hashed with bcrypt)
- `role` (Enum: `ADMIN`, `MARKETING_MANAGER`, `CONTENT_CREATOR`, default `CONTENT_CREATOR`)
- `workspaceId` (ObjectId -> `Workspace`, required, indexed)
- `isActive` (Boolean, default `true`)
- `lastLoginAt` (Date)
- Timestamps & compound index `{ workspaceId: 1, role: 1 }`

### `BrandProfile`
- `workspaceId` (ObjectId -> `Workspace`, required, indexed)
- `createdBy` (ObjectId -> `User`, required)
- `brandName` (String, required)
- `industry` (String, required)
- `brandDescription` (String, required)
- `targetAudience` (String, required)
- `brandPersonality` (String[], default `[]`)
- `communicationTone` (String, required)
- `preferredWritingStyle` (String, required)
- `productsAndServices` (String[], default `[]`)
- `preferredHashtags` (String[], default `[]`)
- `prohibitedHashtags` (String[], default `[]`)
- `wordsToAvoid` (String[], default `[]`)
- `brandWebsite` (String, optional)
- Timestamps & compound index `{ workspaceId: 1, brandName: 1 }`

## 3. Foundation Schemas (Day 2–5 Ready)
The following Mongoose schemas establish clean references and indexes without premature business logic:
- **`Campaign`**: `workspaceId`, `brandProfileId`, `createdBy`, `title`, `objective`, `status`
- **`Content`**: `workspaceId`, `campaignId`, `brandProfileId`, `authorId`, `platform`, `title`, `body`, `status`
- **`SocialAccount`**: `workspaceId`, `platform`, `accountName`, `accountHandle`, `isConnected`
- **`ScheduledPost`**: `workspaceId`, `contentId`, `socialAccountId`, `scheduledFor`, `status`
- **`Approval`**: `workspaceId`, `contentId`, `submittedBy`, `reviewedBy`, `decision`, `comment`
- **`Analytics`**: `workspaceId`, `campaignId`, `contentId`, `platform`, `impressions`, `engagements`, `clicks`, `recordedAt`
