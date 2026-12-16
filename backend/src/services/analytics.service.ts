import mongoose from "mongoose";
import {
  AIUsageLog,
  AnalyticsSnapshot,
  Approval,
  Campaign,
  ConnectedIntegration,
  Content,
  PublishingRecord,
  ScheduledPost,
  WeeklyReport
} from "../models";
import { AppError } from "../utils/appError";
import { generateWeeklyReportNarrative } from "./ai/ai.service";
import { decryptSecret } from "./integrations/token.service";
import { testWordPressConnection } from "./integrations/providers/wordpress/wordpress.client";
import { env } from "../config/env";

export interface AnalyticsFilterParams {
  workspaceId: string;
  startDate?: string;
  endDate?: string;
  campaignId?: string;
  platform?: string;
  status?: string;
}

const buildDateRange = (startDate?: string, endDate?: string) => {
  if (!startDate && !endDate) return null;
  const range: Record<string, Date> = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
};

export const getWorkspaceAnalyticsOverview = async (
  filters: AnalyticsFilterParams
) => {
  const wsId = new mongoose.Types.ObjectId(filters.workspaceId);
  const dateRange = buildDateRange(filters.startDate, filters.endDate);

  const contentMatch: Record<string, unknown> = { workspaceId: wsId };
  const campaignMatch: Record<string, unknown> = { workspaceId: wsId };
  const publishMatch: Record<string, unknown> = { workspaceId: wsId };
  const scheduleMatch: Record<string, unknown> = { workspaceId: wsId };
  const aiMatch: Record<string, unknown> = { workspaceId: wsId };

  if (dateRange) {
    contentMatch.createdAt = dateRange;
    campaignMatch.createdAt = dateRange;
    publishMatch.createdAt = dateRange;
    scheduleMatch.createdAt = dateRange;
    aiMatch.createdAt = dateRange;
  }
  if (filters.campaignId) {
    const cId = new mongoose.Types.ObjectId(filters.campaignId);
    contentMatch.campaignId = cId;
    campaignMatch._id = cId;
    scheduleMatch.campaignId = cId;
  }
  if (filters.platform) {
    contentMatch.platform = filters.platform;
    scheduleMatch.platform = filters.platform;
    if (
      filters.platform === "LINKEDIN" ||
      filters.platform === "WORDPRESS" ||
      filters.platform === "MOCK"
    ) {
      publishMatch.provider = filters.platform;
    }
  }
  if (filters.status) {
    contentMatch.status = filters.status;
  }

  const [
    campaigns,
    contents,
    scheduledPosts,
    publishingRecords,
    pendingApprovalsCount,
    connectedIntegrations,
    aiSummaryAgg,
    snapshots
  ] = await Promise.all([
    Campaign.find(campaignMatch).sort({ createdAt: -1 }),
    Content.find(contentMatch)
      .populate("campaignId", "title")
      .sort({ updatedAt: -1 }),
    ScheduledPost.find(scheduleMatch),
    PublishingRecord.find(publishMatch)
      .populate("contentId", "title seoTitle platform campaignId status")
      .sort({ createdAt: -1 }),
    Approval.countDocuments({ workspaceId: wsId, status: "PENDING" }),
    ConnectedIntegration.find({
      workspaceId: wsId,
      connectionStatus: "CONNECTED"
    }),
    AIUsageLog.aggregate([
      { $match: aiMatch },
      {
        $group: {
          _id: null,
          totalAiGenerations: { $sum: 1 },
          totalTokens: { $sum: { $ifNull: ["$totalTokens", 0] } },
          tokensMeasuredCount: {
            $sum: { $cond: [{ $ne: ["$totalTokens", null] }, 1, 0] }
          },
          estimatedCost: { $sum: { $ifNull: ["$estimatedCost", 0] } },
          costConfiguredCount: {
            $sum: { $cond: ["$isCostConfigured", 1, 0] }
          }
        }
      }
    ]),
    AnalyticsSnapshot.find({ workspaceId: wsId })
      .sort({ collectedAt: -1 })
      .limit(100)
  ]);

  const publishedRecords = publishingRecords.filter(
    (r) => r.publishingStatus === "PUBLISHED"
  );
  const failedRecords = publishingRecords.filter(
    (r) => r.publishingStatus === "FAILED"
  );
  const totalPublishAttempts = publishedRecords.length + failedRecords.length;
  const publishingSuccessRate =
    totalPublishAttempts > 0
      ? Number(
          ((publishedRecords.length / totalPublishAttempts) * 100).toFixed(1)
        )
      : null;

  const activeScheduledCount = scheduledPosts.filter(
    (s) => s.status === "SCHEDULED" || s.status === "PROCESSING"
  ).length;
  const failedPostsCount =
    contents.filter((c) => c.status === "FAILED").length || failedRecords.length;

  const aiRaw = aiSummaryAgg[0] || {
    totalAiGenerations: 0,
    totalTokens: 0,
    tokensMeasuredCount: 0,
    estimatedCost: 0,
    costConfiguredCount: 0
  };

  // Campaign breakdown calculated strictly from database records
  const campaignAnalytics = campaigns.map((camp) => {
    const campContents = contents.filter((c) => {
      const rawCid = c.campaignId as unknown;
      const cid =
        rawCid && typeof rawCid === "object" && "_id" in rawCid
          ? String((rawCid as { _id: unknown })._id)
          : rawCid
            ? String(rawCid)
            : undefined;
      return cid === camp._id.toString();
    });
    const campContentIds = new Set(campContents.map((c) => c._id.toString()));

    const campPublished = campContents.filter(
      (c) => c.status === "PUBLISHED"
    ).length;
    const campApproved = campContents.filter(
      (c) =>
        c.status === "APPROVED" ||
        c.status === "SCHEDULED" ||
        c.status === "PUBLISHED"
    ).length;
    const campFailed = campContents.filter((c) => c.status === "FAILED").length;
    const campSnapshots = snapshots.filter(
      (s) =>
        s.campaignId?.toString() === camp._id.toString() ||
        (s.contentId && campContentIds.has(s.contentId.toString()))
    );

    const hasExternalMetrics = campSnapshots.some(
      (s) => s.impressions !== null || s.engagements !== null
    );

    return {
      campaignId: camp._id.toString(),
      title: camp.title,
      objective: camp.objective,
      status: camp.status,
      startDate: camp.createdAt,
      endDate: camp.updatedAt,
      generatedPosts: campContents.length,
      approvedPosts: campApproved,
      publishedPosts: campPublished,
      failedPosts: campFailed,
      platformsUsed: Array.from(new Set(campContents.map((c) => c.platform))),
      externalMetricsAvailable: hasExternalMetrics,
      impressions: hasExternalMetrics
        ? campSnapshots.reduce((acc, s) => acc + (s.impressions || 0), 0)
        : null,
      engagements: hasExternalMetrics
        ? campSnapshots.reduce((acc, s) => acc + (s.engagements || 0), 0)
        : null
    };
  });

  // Platform analytics: LinkedIn & WordPress
  const linkedInIntegration = connectedIntegrations.find(
    (i) => i.provider === "LINKEDIN"
  );
  const wpIntegration = connectedIntegrations.find(
    (i) => i.provider === "WORDPRESS"
  );

  const liPublished = publishedRecords.filter((r) => r.provider === "LINKEDIN");
  const liFailed = failedRecords.filter((r) => r.provider === "LINKEDIN");
  const liSnapshots = snapshots.filter(
    (s) => s.platform === "LINKEDIN" && s.source === "LINKEDIN_API"
  );
  const liHasExternal = liSnapshots.length > 0;

  const wpPublished = publishedRecords.filter((r) => r.provider === "WORDPRESS");
  const wpFailed = failedRecords.filter((r) => r.provider === "WORDPRESS");
  const wpDraftBlogsCount = contents.filter(
    (c) => c.platform === "BLOG" && c.status === "DRAFT"
  ).length;

  const platformBreakdownMap = new Map<
    string,
    { platform: string; total: number; published: number; failed: number }
  >();
  for (const c of contents) {
    const entry = platformBreakdownMap.get(c.platform) || {
      platform: c.platform,
      total: 0,
      published: 0,
      failed: 0
    };
    entry.total += 1;
    if (c.status === "PUBLISHED") entry.published += 1;
    if (c.status === "FAILED") entry.failed += 1;
    platformBreakdownMap.set(c.platform, entry);
  }

  return {
    overview: {
      totalCampaigns: campaigns.length,
      totalContentGenerated: contents.length,
      totalPublishedPosts:
        contents.filter((c) => c.status === "PUBLISHED").length ||
        publishedRecords.length,
      totalScheduledPosts: activeScheduledCount,
      totalFailedPosts: failedPostsCount,
      totalPendingApprovals: pendingApprovalsCount,
      totalConnectedPlatforms: connectedIntegrations.length,
      publishingSuccessRate,
      totalAiGenerations: aiRaw.totalAiGenerations,
      aiTokensTotal:
        aiRaw.tokensMeasuredCount > 0 ? aiRaw.totalTokens : null,
      aiEstimatedCostUsd:
        aiRaw.costConfiguredCount > 0
          ? Number(aiRaw.estimatedCost.toFixed(6))
          : null
    },
    campaigns: campaignAnalytics,
    platformBreakdown: Array.from(platformBreakdownMap.values()),
    platforms: {
      linkedin: {
        connected: Boolean(linkedInIntegration),
        accountName: linkedInIntegration?.accountName || null,
        publishedPostsCount: liPublished.length,
        failedPostsCount: liFailed.length,
        publishedPosts: liPublished.slice(0, 15).map((r) => ({
          id: r._id.toString(),
          externalPostId: r.externalPostId,
          externalPostUrl: r.externalPostUrl,
          publishedAt: r.publishedAt
        })),
        externalMetricsAvailable: liHasExternal,
        impressions: liHasExternal
          ? liSnapshots.reduce((sum, s) => sum + (s.impressions || 0), 0)
          : null,
        reach: liHasExternal
          ? liSnapshots.reduce((sum, s) => sum + (s.reach || 0), 0)
          : null,
        likes: liHasExternal
          ? liSnapshots.reduce((sum, s) => sum + (s.likes || 0), 0)
          : null,
        comments: liHasExternal
          ? liSnapshots.reduce((sum, s) => sum + (s.comments || 0), 0)
          : null,
        shares: liHasExternal
          ? liSnapshots.reduce((sum, s) => sum + (s.shares || 0), 0)
          : null,
        clicks: liHasExternal
          ? liSnapshots.reduce((sum, s) => sum + (s.clicks || 0), 0)
          : null,
        limitationNote: liHasExternal
          ? null
          : "LinkedIn Share on LinkedIn / OpenID Connect permissions do not expose member post impressions or engagement analytics unless LinkedIn Member Analytics API access is approved."
      },
      wordpress: {
        connected: Boolean(wpIntegration),
        siteName: wpIntegration?.accountName || null,
        siteUrl: wpIntegration?.siteUrl || null,
        publishedArticlesCount: wpPublished.length,
        draftArticlesCount: wpDraftBlogsCount,
        failedArticlesCount: wpFailed.length,
        publishedArticles: wpPublished.slice(0, 15).map((r) => {
          const contentObj =
            r.contentId && typeof r.contentId === "object"
              ? (r.contentId as { title?: string; seoTitle?: string })
              : null;
          return {
            id: r._id.toString(),
            title:
              contentObj?.seoTitle || contentObj?.title || "WordPress Article",
            externalPostId: r.externalPostId,
            externalPostUrl: r.externalPostUrl,
            publishedAt: r.publishedAt
          };
        }),
        limitationNote:
          "WordPress REST API provides publication confirmation, post IDs, and URLs; social engagement metrics are not natively provided by WordPress."
      }
    },
    snapshots
  };
};

export const getCampaignIntelligence = async (workspaceId: string) => {
  const wsId = new mongoose.Types.ObjectId(workspaceId);
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [
    campaigns,
    contents,
    approvals,
    publishingRecords,
    aiByFeatureAgg,
    snapshots
  ] = await Promise.all([
    Campaign.find({ workspaceId: wsId }),
    Content.find({ workspaceId: wsId }),
    Approval.find({
      workspaceId: wsId,
      reviewedAt: { $exists: true, $ne: null }
    }),
    PublishingRecord.find({ workspaceId: wsId }),
    AIUsageLog.aggregate([
      { $match: { workspaceId: wsId } },
      {
        $group: {
          _id: "$feature",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]),
    AnalyticsSnapshot.find({ workspaceId: wsId })
  ]);

  // Approval turnaround time (hours)
  let averageApprovalTurnaroundHours: number | null = null;
  if (approvals.length > 0) {
    const totalHours = approvals.reduce((sum, app) => {
      if (!app.reviewedAt || !app.submittedAt) return sum;
      const diffMs = Math.max(
        0,
        app.reviewedAt.getTime() - app.submittedAt.getTime()
      );
      return sum + diffMs / (1000 * 60 * 60);
    }, 0);
    averageApprovalTurnaroundHours = Number(
      (totalHours / approvals.length).toFixed(2)
    );
  }

  // Platform & contentType frequency
  const platformCounts = new Map<string, number>();
  const contentTypeCounts = new Map<string, number>();
  for (const c of contents) {
    platformCounts.set(c.platform, (platformCounts.get(c.platform) || 0) + 1);
    const cType = c.contentType || "POST";
    contentTypeCounts.set(cType, (contentTypeCounts.get(cType) || 0) + 1);
  }

  const mostFrequentlyUsedPlatforms = Array.from(platformCounts.entries())
    .map(([platform, count]) => ({
      platform,
      count,
      publishedCount: contents.filter(
        (c) => c.platform === platform && c.status === "PUBLISHED"
      ).length
    }))
    .sort((a, b) => b.count - a.count);

  const contentTypeDistribution = Array.from(contentTypeCounts.entries())
    .map(([contentType, count]) => ({ contentType, count }))
    .sort((a, b) => b.count - a.count);

  // Publishing failure trend (last 7 days vs prior 7 days)
  const recentFailures = publishingRecords.filter(
    (r) => r.publishingStatus === "FAILED" && r.createdAt >= sevenDaysAgo
  ).length;
  const previousFailures = publishingRecords.filter(
    (r) =>
      r.publishingStatus === "FAILED" &&
      r.createdAt >= fourteenDaysAgo &&
      r.createdAt < sevenDaysAgo
  ).length;

  const failureTrendDirection =
    recentFailures > previousFailures
      ? "INCREASING"
      : recentFailures < previousFailures
        ? "DECREASING"
        : "STABLE";

  // Incomplete campaign schedules (campaigns having DRAFT or APPROVED content not yet SCHEDULED/PUBLISHED)
  const incompleteCampaignSchedules = campaigns
    .map((camp) => {
      const campContents = contents.filter(
        (c) => c.campaignId?.toString() === camp._id.toString()
      );
      const unscheduledCount = campContents.filter(
        (c) =>
          c.status === "DRAFT" ||
          c.status === "APPROVED" ||
          c.status === "REVISION_REQUESTED"
      ).length;
      return {
        campaignId: camp._id.toString(),
        title: camp.title,
        totalAssets: campContents.length,
        unscheduledAssets: unscheduledCount
      };
    })
    .filter((item) => item.unscheduledAssets > 0 || item.totalAssets === 0);

  // Best performing campaigns based on real published count + snapshots
  const bestPerformingCampaigns = campaigns
    .map((camp) => {
      const campContents = contents.filter(
        (c) => c.campaignId?.toString() === camp._id.toString()
      );
      const publishedCount = campContents.filter(
        (c) => c.status === "PUBLISHED"
      ).length;
      const campSnaps = snapshots.filter(
        (s) => s.campaignId?.toString() === camp._id.toString()
      );
      const engagementTotal = campSnaps.some((s) => s.engagements !== null)
        ? campSnaps.reduce((sum, s) => sum + (s.engagements || 0), 0)
        : null;

      return {
        campaignId: camp._id.toString(),
        title: camp.title,
        objective: camp.objective,
        publishedCount,
        totalAssets: campContents.length,
        engagementTotal
      };
    })
    .sort((a, b) => {
      if (a.engagementTotal !== null && b.engagementTotal !== null) {
        return b.engagementTotal - a.engagementTotal;
      }
      return b.publishedCount - a.publishedCount;
    })
    .slice(0, 5);

  // Publishing consistency (distinct days with published content in last 30 days)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const activePublishDays = new Set(
    publishingRecords
      .filter(
        (r) =>
          r.publishingStatus === "PUBLISHED" &&
          r.publishedAt &&
          r.publishedAt >= thirtyDaysAgo
      )
      .map((r) => r.publishedAt!.toISOString().slice(0, 10))
  ).size;

  return {
    bestPerformingCampaigns,
    mostFrequentlyUsedPlatforms,
    contentTypeDistribution,
    averageApprovalTurnaroundHours,
    publishingConsistencyDaysLast30: activePublishDays,
    publishingFailureTrend: {
      recent7DaysFailures: recentFailures,
      previous7DaysFailures: previousFailures,
      direction: failureTrendDirection
    },
    incompleteCampaignSchedules,
    aiUsageByFeature: aiByFeatureAgg.map((f) => ({
      feature: f._id as string,
      requests: f.count as number
    }))
  };
};

export const syncExternalPlatformMetrics = async (workspaceId: string) => {
  const wsId = new mongoose.Types.ObjectId(workspaceId);
  const results: Array<{
    provider: string;
    status: "SYNCED" | "UNAVAILABLE" | "ERROR";
    message: string;
    snapshotsCreated: number;
  }> = [];

  const linkedIn = await ConnectedIntegration.findOne({
    workspaceId: wsId,
    provider: "LINKEDIN",
    connectionStatus: "CONNECTED"
  }).select("+encryptedAccessToken");

  if (linkedIn && linkedIn.encryptedAccessToken) {
    const liRecords = await PublishingRecord.find({
      workspaceId: wsId,
      provider: "LINKEDIN",
      publishingStatus: "PUBLISHED",
      externalPostId: { $exists: true, $ne: "" }
    }).limit(20);

    if (liRecords.length === 0) {
      results.push({
        provider: "LINKEDIN",
        status: "UNAVAILABLE",
        message: "No published LinkedIn posts found in this workspace yet.",
        snapshotsCreated: 0
      });
    } else {
      const token = decryptSecret(linkedIn.encryptedAccessToken);
      let syncedCount = 0;
      let permissionDenied = false;
      let lastMessage = "";

      for (const rec of liRecords) {
        if (!rec.externalPostId) continue;
        try {
          // Official LinkedIn share statistics / member analytics endpoint check
          const res = await fetch(
            `https://api.linkedin.com/rest/memberCreatorPostAnalytics?q=entity&entity=(share:${encodeURIComponent(rec.externalPostId)})&queryType=IMPRESSION`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "X-Restli-Protocol-Version": "2.0.0",
                "LinkedIn-Version": env.linkedinApiVersion
              }
            }
          );

          if (res.status === 401) {
            linkedIn.connectionStatus = "EXPIRED";
            linkedIn.lastError = "LinkedIn token expired during analytics sync";
            await linkedIn.save();
            lastMessage = "LinkedIn access token expired or revoked.";
            permissionDenied = true;
            break;
          }

          if (res.status === 403 || res.status === 404) {
            permissionDenied = true;
            lastMessage =
              "LinkedIn Member Post Analytics API permission (r_member_postAnalytics) is not granted on the configured app; metrics remain unavailable.";
            break;
          }

          if (res.status === 429) {
            lastMessage = "LinkedIn API rate limit reached during sync.";
            break;
          }

          if (res.ok) {
            const payload = (await res.json()) as {
              elements?: Array<{ count?: number }>;
            };
            const impressions = payload.elements?.[0]?.count ?? null;
            if (impressions !== null) {
              const content = await Content.findById(rec.contentId);
              const todayStart = new Date();
              todayStart.setUTCHours(0, 0, 0, 0);

              const existingToday = await AnalyticsSnapshot.findOne({
                workspaceId: wsId,
                contentId: rec.contentId,
                externalPostId: rec.externalPostId,
                collectedAt: { $gte: todayStart }
              });

              if (!existingToday) {
                await AnalyticsSnapshot.create({
                  workspaceId: wsId,
                  campaignId: content?.campaignId,
                  contentId: rec.contentId,
                  platform: "LINKEDIN",
                  externalPostId: rec.externalPostId,
                  impressions,
                  source: "LINKEDIN_API",
                  collectedAt: new Date(),
                  recordedAt: new Date()
                });
                syncedCount += 1;
              }
            }
          }
        } catch {
          lastMessage = "Network error communicating with LinkedIn API.";
        }
      }

      results.push({
        provider: "LINKEDIN",
        status: permissionDenied ? "UNAVAILABLE" : "SYNCED",
        message:
          lastMessage ||
          `Synced ${syncedCount} LinkedIn analytics snapshot(s).`,
        snapshotsCreated: syncedCount
      });
    }
  } else {
    results.push({
      provider: "LINKEDIN",
      status: "UNAVAILABLE",
      message: "LinkedIn is not connected for this workspace.",
      snapshotsCreated: 0
    });
  }

  const wordPress = await ConnectedIntegration.findOne({
    workspaceId: wsId,
    provider: "WORDPRESS",
    connectionStatus: "CONNECTED"
  }).select("+encryptedApplicationPassword");

  if (
    wordPress &&
    wordPress.siteUrl &&
    wordPress.username &&
    wordPress.encryptedApplicationPassword
  ) {
    try {
      const info = await testWordPressConnection({
        siteUrl: wordPress.siteUrl,
        username: wordPress.username,
        applicationPassword: decryptSecret(
          wordPress.encryptedApplicationPassword
        )
      });
      wordPress.lastValidatedAt = new Date();
      await wordPress.save();
      results.push({
        provider: "WORDPRESS",
        status: "SYNCED",
        message: `Verified WordPress site "${info.siteName}". Article counts and URLs are tracked internally.`,
        snapshotsCreated: 0
      });
    } catch (err) {
      results.push({
        provider: "WORDPRESS",
        status: "ERROR",
        message:
          err instanceof Error
            ? err.message
            : "WordPress verification failed during sync",
        snapshotsCreated: 0
      });
    }
  } else {
    results.push({
      provider: "WORDPRESS",
      status: "UNAVAILABLE",
      message: "WordPress is not connected for this workspace.",
      snapshotsCreated: 0
    });
  }

  return { results };
};

export const generateAndSaveWeeklyReport = async (params: {
  workspaceId: string;
  userId: string;
  periodStart?: string;
  periodEnd?: string;
}) => {
  const end = params.periodEnd ? new Date(params.periodEnd) : new Date();
  end.setHours(23, 59, 59, 999);
  const start = params.periodStart
    ? new Date(params.periodStart)
    : new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
  start.setHours(0, 0, 0, 0);

  if (start > end) {
    throw new AppError("periodStart must be before periodEnd", 400);
  }

  const analytics = await getWorkspaceAnalyticsOverview({
    workspaceId: params.workspaceId,
    startDate: start.toISOString(),
    endDate: end.toISOString()
  });

  const metricsSnapshot = {
    periodStart: start.toISOString(),
    periodEnd: end.toISOString(),
    totalCampaigns: analytics.overview.totalCampaigns,
    contentGenerated: analytics.overview.totalContentGenerated,
    postsPublished: analytics.overview.totalPublishedPosts,
    publishingFailures: analytics.overview.totalFailedPosts,
    pendingApprovals: analytics.overview.totalPendingApprovals,
    publishingSuccessRate: analytics.overview.publishingSuccessRate,
    totalAiRequests: analytics.overview.totalAiGenerations,
    aiTokensTotal: analytics.overview.aiTokensTotal,
    platformActivity: analytics.platformBreakdown.map((p) => ({
      platform: p.platform,
      published: p.published,
      failed: p.failed
    })),
    campaigns: analytics.campaigns.map((c) => ({
      title: c.title,
      status: c.status,
      generatedPosts: c.generatedPosts,
      publishedPosts: c.publishedPosts,
      failedPosts: c.failedPosts
    }))
  };

  const { report, ai } = await generateWeeklyReportNarrative({
    workspaceId: params.workspaceId,
    userId: params.userId,
    metricsSnapshot
  });

  const saved = await WeeklyReport.create({
    workspaceId: params.workspaceId,
    createdBy: params.userId,
    periodStart: start,
    periodEnd: end,
    metricsSnapshot,
    summaryNarrative: report.summaryNarrative,
    successfulActivities: report.successfulActivities,
    areasForImprovement: report.areasForImprovement,
    suggestedNextActions: report.suggestedNextActions,
    aiProvider: ai.provider,
    aiModel: ai.model
  });

  return { report: saved, ai };
};

export const listWeeklyReports = async (workspaceId: string) => {
  return WeeklyReport.find({ workspaceId })
    .populate("createdBy", "firstName lastName email")
    .sort({ createdAt: -1 })
    .limit(30);
};

export const getWeeklyReportById = async (
  reportId: string,
  workspaceId: string
) => {
  const report = await WeeklyReport.findOne({ _id: reportId, workspaceId })
    .populate("createdBy", "firstName lastName email");
  if (!report) {
    throw new AppError("Weekly report not found in this workspace", 404);
  }
  return report;
};
