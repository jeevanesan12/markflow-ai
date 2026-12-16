export type UserRole = "ADMIN" | "MARKETING_MANAGER" | "CONTENT_CREATOR";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  workspaceId: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: "FREE" | "PRO" | "ENTERPRISE";
  settings?: {
    defaultTimezone: string;
    requireApprovalBeforePublish: boolean;
  };
}

export interface AuthResponseData {
  token: string;
  user: User;
  workspace: Workspace | null;
}

export interface BrandProfile {
  _id: string;
  workspaceId: string;
  createdBy: string;
  brandName: string;
  industry: string;
  brandDescription: string;
  targetAudience: string;
  brandPersonality: string[];
  communicationTone: string;
  preferredWritingStyle: string;
  productsAndServices: string[];
  preferredHashtags: string[];
  prohibitedHashtags: string[];
  wordsToAvoid: string[];
  brandWebsite?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrandProfilePayload {
  brandName: string;
  industry: string;
  brandDescription: string;
  targetAudience: string;
  brandPersonality: string[];
  communicationTone: string;
  preferredWritingStyle: string;
  productsAndServices: string[];
  preferredHashtags: string[];
  prohibitedHashtags: string[];
  wordsToAvoid: string[];
  brandWebsite?: string;
}

export interface AiExecutionMeta {
  provider: "groq" | "fallback";
  isFallback: boolean;
  model: string;
  fallbackReason?: string;
}

export type SocialPlatform = "LINKEDIN" | "INSTAGRAM" | "FACEBOOK";
export type ContentPlatform =
  | "LINKEDIN"
  | "INSTAGRAM"
  | "FACEBOOK"
  | "TWITTER"
  | "BLOG"
  | "PROMO";
export type SupportedLanguage = "English" | "Tamil" | "Hindi";

export interface Campaign {
  _id: string;
  workspaceId: string;
  brandProfileId:
    | string
    | { _id: string; brandName: string; industry?: string };
  createdBy: string;
  title: string;
  objective: string;
  productOrService?: string;
  targetAudience?: string;
  description?: string;
  mainMessage?: string;
  preferredPlatforms: string[];
  tone?: string;
  callToAction?: string;
  keywords: string[];
  concept?: string;
  headline?: string;
  mainMarketingMessage?: string;
  audienceInsights?: string;
  contentAngles: string[];
  ctaSuggestions: string[];
  generatedKeywords: string[];
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
  status: "DRAFT" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
}

export interface CampaignPayload {
  brandProfileId: string;
  title: string;
  objective: string;
  productOrService?: string;
  targetAudience?: string;
  description?: string;
  mainMessage?: string;
  preferredPlatforms?: string[];
  tone?: string;
  callToAction?: string;
  keywords?: string[];
  concept?: string;
  headline?: string;
  mainMarketingMessage?: string;
  audienceInsights?: string;
  contentAngles?: string[];
  ctaSuggestions?: string[];
  generatedKeywords?: string[];
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
  status?: "DRAFT" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
}

export interface BlogHeading {
  level: "H2" | "H3";
  text: string;
}

export type ContentWorkflowStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUESTED"
  | "SCHEDULED"
  | "PUBLISHED"
  | "FAILED"
  | "CANCELLED";

export interface ContentItem {
  _id: string;
  workspaceId: string;
  campaignId?: string | { _id: string; title: string; objective?: string };
  brandProfileId: string | { _id: string; brandName: string; industry?: string };
  authorId:
    | string
    | { _id: string; firstName: string; lastName: string; email: string; role?: UserRole };
  platform: ContentPlatform;
  contentType?: string;
  title?: string;
  body: string;
  seoTitle?: string;
  metaDescription?: string;
  introduction?: string;
  headings?: BlogHeading[];
  conclusion?: string;
  cta?: string;
  keywords: string[];
  tags: string[];
  hashtags: string[];
  language: SupportedLanguage;
  wordCount?: number;
  estimatedReadingMinutes?: number;
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
  status: ContentWorkflowStatus;
  latestApprovalId?: string;
  lastFeedback?: string;
  scheduledFor?: string;
  publishedAt?: string;
  externalPostId?: string;
  externalPostUrl?: string;
  publishedProvider?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentPayload {
  brandProfileId: string;
  campaignId?: string;
  platform: ContentPlatform;
  contentType?: string;
  title?: string;
  body: string;
  seoTitle?: string;
  metaDescription?: string;
  introduction?: string;
  headings?: BlogHeading[];
  conclusion?: string;
  cta?: string;
  keywords?: string[];
  tags?: string[];
  hashtags?: string[];
  language?: SupportedLanguage;
  imageUrl?: string;
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
  status?: ContentItem["status"];
}

export interface AiCampaignGeneratePayload {
  brandProfileId: string;
  campaignName: string;
  productOrService: string;
  objective: string;
  targetAudience: string;
  description: string;
  mainMessage: string;
  preferredPlatforms: string[];
  tone: string;
  callToAction: string;
  keywords: string[];
  saveCampaign?: boolean;
}

export interface AiCampaignGenerated {
  concept: string;
  headline: string;
  mainMarketingMessage: string;
  audienceInsights: string;
  contentAngles: string[];
  ctaSuggestions: string[];
  keywords: string[];
}

export interface AiCampaignResponseData {
  generated: AiCampaignGenerated;
  campaign: Campaign | null;
  brand: { id: string; brandName: string; industry: string };
  ai: AiExecutionMeta;
}

export interface AiSocialGeneratePayload {
  brandProfileId: string;
  campaignId?: string;
  platform: SocialPlatform;
  brief: string;
  contentType: string;
  tone?: string;
}

export interface AiSocialResult {
  platform: SocialPlatform;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string[];
  characterCount: number;
  characterLimit: number;
}

export interface AiSocialResponseData {
  social: AiSocialResult;
  brand: { id: string; brandName: string };
  ai: AiExecutionMeta;
}

export interface AiBlogGeneratePayload {
  brandProfileId: string;
  campaignId?: string;
  topic: string;
  targetAudience: string;
  keywords: string[];
  articlePurpose: string;
  tone: string;
  desiredWordCount: number;
  regenerateSection?:
    | "all"
    | "seoTitle"
    | "metaDescription"
    | "introduction"
    | "headings"
    | "body"
    | "conclusion"
    | "cta";
  existingDraft?: Partial<AiBlogResult>;
}

export interface AiBlogResult {
  seoTitle: string;
  metaDescription: string;
  introduction: string;
  headings: BlogHeading[];
  body: string;
  conclusion: string;
  cta: string;
  keywords: string[];
  tags: string[];
  wordCount: number;
  estimatedReadingMinutes: number;
}

export interface AiBlogResponseData {
  blog: AiBlogResult;
  brand: { id: string; brandName: string };
  ai: AiExecutionMeta;
}

export type RepurposeTarget =
  | "all"
  | "linkedin"
  | "instagram"
  | "facebook"
  | "promotional"
  | "hashtags"
  | "ctas";

export interface AiRepurposePayload {
  brandProfileId: string;
  campaignId?: string;
  sourceType: "brief" | "blog";
  sourceTitle?: string;
  sourceContent: string;
  regenerateTarget?: RepurposeTarget;
}

export interface AiRepurposeResult {
  linkedinPost: string;
  instagramCaption: string;
  facebookPost: string;
  promotionalCopy: string;
  hashtags: string[];
  ctaVariations: string[];
}

export interface AiRepurposeResponseData {
  repurposed: AiRepurposeResult;
  brand: { id: string; brandName: string };
  ai: AiExecutionMeta;
}

export interface AiHashtagPayload {
  brandProfileId: string;
  topic: string;
  platform: SocialPlatform;
}

export interface AiHashtagResponseData {
  hashtags: {
    broad: string[];
    niche: string[];
    brandSpecific: string[];
    filteredProhibitedCount: number;
  };
  brand: { id: string; brandName: string };
  ai: AiExecutionMeta;
}

export interface AiSeoAnalyzePayload {
  brandProfileId?: string;
  title: string;
  metaDescription: string;
  body: string;
  targetKeywords: string[];
}

export interface AiSeoResponseData {
  seo: {
    overallScore: number;
    titleAnalysis: { score: number; feedback: string };
    metaDescriptionAnalysis: { score: number; feedback: string };
    keywordAnalysis: {
      foundKeywords: string[];
      missingKeywords: string[];
      feedback: string;
    };
    headingStructure: { headingCount: number; feedback: string };
    contentOrganization: { feedback: string };
    internalLinkingOpportunities: string[];
  };
  ai: AiExecutionMeta;
}

export interface AiReadabilityResult {
  wordCount: number;
  sentenceCount: number;
  averageSentenceLength: number;
  paragraphCount: number;
  averageParagraphLength: number;
  estimatedReadingMinutes: number;
  feedback: string[];
}

export interface AiLocalizePayload {
  brandProfileId: string;
  targetLanguage: SupportedLanguage;
  title?: string;
  content: string;
  cta?: string;
}

export interface AiLocalizeResponseData {
  localization: {
    targetLanguage: SupportedLanguage;
    localizedTitle: string;
    localizedContent: string;
    localizedCta: string;
    toneNotes: string;
  };
  brand: { id: string; brandName: string };
  ai: AiExecutionMeta;
}

export interface HealthStatus {
  status: "ok" | "degraded";
  api: string;
  database: string;
  environment: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiValidationError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ApiValidationError[];
}

export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUESTED"
  | "SUPERSEDED";

export interface PopulatedUserSummary {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role?: UserRole;
}

export interface ApprovalRecord {
  _id: string;
  workspaceId: string;
  contentId: string | ContentItem;
  submittedBy: string | PopulatedUserSummary;
  reviewerId?: string | PopulatedUserSummary;
  status: ApprovalStatus;
  feedback?: string;
  version: number;
  submittedAt: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowHistoryEntry {
  _id: string;
  workspaceId: string;
  contentId: string | { _id: string; title?: string; platform?: string; status?: string };
  approvalId?: string;
  scheduledPostId?: string;
  actorId?: string | PopulatedUserSummary;
  action: string;
  fromStatus?: string;
  toStatus: string;
  note?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export type ScheduledPostStatus =
  | "SCHEDULED"
  | "PROCESSING"
  | "PUBLISHED"
  | "FAILED"
  | "CANCELLED";

export type PublishTargetProvider = "LINKEDIN" | "WORDPRESS" | "MOCK";

export interface ScheduledPostItem {
  _id: string;
  workspaceId: string;
  contentId: string | ContentItem;
  campaignId?: string | { _id: string; title: string; objective?: string };
  createdBy: string;
  platform: ContentPlatform;
  targetProvider?: PublishTargetProvider;
  scheduledAt: string;
  timezone: string;
  status: ScheduledPostStatus;
  attempts: number;
  maxAttempts: number;
  nextRetryAt?: string;
  lastError?: string;
  lastAttemptAt?: string;
  publishedAt?: string;
  externalPostId?: string;
  externalPostUrl?: string;
  providerName?: string;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarResponseData {
  timezone: string;
  scheduledPosts: ScheduledPostItem[];
  contents: ContentItem[];
  campaigns: Array<{ _id: string; title: string; objective: string }>;
}

export interface PublishingRecordItem {
  _id: string;
  workspaceId: string;
  contentId: string | { _id: string; title?: string; seoTitle?: string; platform?: string };
  scheduledPostId?: string;
  provider: PublishTargetProvider;
  externalAccountId?: string;
  externalPostId?: string;
  externalPostUrl?: string;
  publishingStatus: "PENDING" | "PUBLISHED" | "FAILED";
  publishedAt?: string;
  attemptCount: number;
  lastError?: string;
  isSimulated: boolean;
  createdAt: string;
}

export interface ContentWorkflowDetails {
  content: ContentItem;
  approvals: ApprovalRecord[];
  history: WorkflowHistoryEntry[];
  scheduledPosts: ScheduledPostItem[];
  publishingRecords?: PublishingRecordItem[];
}

export type IntegrationProvider = "LINKEDIN" | "WORDPRESS";

export interface ConnectedIntegrationItem {
  id: string;
  workspaceId: string;
  provider: IntegrationProvider;
  integrationType: "SOCIAL" | "CMS";
  accountName: string;
  externalAccountId?: string;
  siteUrl?: string;
  username?: string;
  grantedScopes: string[];
  connectionStatus: "CONNECTED" | "DISCONNECTED" | "EXPIRED" | "ERROR";
  tokenExpiresAt?: string;
  lastValidatedAt?: string;
  lastError?: string;
  metadata?: Record<string, unknown>;
  updatedAt: string;
}

export interface NotificationItem {
  _id: string;
  workspaceId: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  relatedContentId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AnalyticsOverviewData {
  overview: {
    totalCampaigns: number;
    totalContentGenerated: number;
    totalPublishedPosts: number;
    totalScheduledPosts: number;
    totalFailedPosts: number;
    totalPendingApprovals: number;
    totalConnectedPlatforms: number;
    publishingSuccessRate: number | null;
    totalAiGenerations: number;
    aiTokensTotal: number | null;
    aiEstimatedCostUsd: number | null;
  };
  campaigns: Array<{
    campaignId: string;
    title: string;
    objective: string;
    status: string;
    startDate: string;
    endDate: string;
    generatedPosts: number;
    approvedPosts: number;
    publishedPosts: number;
    failedPosts: number;
    platformsUsed: string[];
    externalMetricsAvailable: boolean;
    impressions: number | null;
    engagements: number | null;
  }>;
  platformBreakdown: Array<{
    platform: string;
    total: number;
    published: number;
    failed: number;
  }>;
  platforms: {
    linkedin: {
      connected: boolean;
      accountName: string | null;
      publishedPostsCount: number;
      failedPostsCount: number;
      publishedPosts: Array<{
        id: string;
        externalPostId?: string;
        externalPostUrl?: string;
        publishedAt?: string;
      }>;
      externalMetricsAvailable: boolean;
      impressions: number | null;
      reach: number | null;
      likes: number | null;
      comments: number | null;
      shares: number | null;
      clicks: number | null;
      limitationNote: string | null;
    };
    wordpress: {
      connected: boolean;
      siteName: string | null;
      siteUrl: string | null;
      publishedArticlesCount: number;
      draftArticlesCount: number;
      failedArticlesCount: number;
      publishedArticles: Array<{
        id: string;
        title: string;
        externalPostId?: string;
        externalPostUrl?: string;
        publishedAt?: string;
      }>;
      limitationNote: string;
    };
  };
}

export interface CampaignIntelligenceData {
  bestPerformingCampaigns: Array<{
    campaignId: string;
    title: string;
    objective: string;
    publishedCount: number;
    totalAssets: number;
    engagementTotal: number | null;
  }>;
  mostFrequentlyUsedPlatforms: Array<{
    platform: string;
    count: number;
    publishedCount: number;
  }>;
  contentTypeDistribution: Array<{
    contentType: string;
    count: number;
  }>;
  averageApprovalTurnaroundHours: number | null;
  publishingConsistencyDaysLast30: number;
  publishingFailureTrend: {
    recent7DaysFailures: number;
    previous7DaysFailures: number;
    direction: "INCREASING" | "DECREASING" | "STABLE";
  };
  incompleteCampaignSchedules: Array<{
    campaignId: string;
    title: string;
    totalAssets: number;
    unscheduledAssets: number;
  }>;
  aiUsageByFeature: Array<{
    feature: string;
    requests: number;
  }>;
}

export interface AiUsageSummaryData {
  summary: {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    groqRequests: number;
    fallbackRequests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    estimatedCostUsd: number | null;
    costPricingConfigured: boolean;
  };
  byFeature: Array<{
    feature: string;
    requests: number;
    successful: number;
    totalTokens: number;
  }>;
  byUser: Array<{
    userId: string | null;
    name: string;
    email?: string;
    requests: number;
    totalTokens: number;
  }>;
  logs: Array<{
    _id: string;
    provider: "groq" | "fallback";
    model: string;
    feature: string;
    requestType: string;
    totalTokens: number | null;
    estimatedCost: number | null;
    status: "SUCCESS" | "FAILED";
    errorCode?: string;
    createdAt: string;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface WeeklyReportItem {
  _id: string;
  periodStart: string;
  periodEnd: string;
  metricsSnapshot: Record<string, unknown>;
  summaryNarrative: string;
  successfulActivities: string[];
  areasForImprovement: string[];
  suggestedNextActions: string[];
  aiProvider: "groq" | "fallback";
  aiModel: string;
  createdAt: string;
}
