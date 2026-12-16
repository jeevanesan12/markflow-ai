import {
  Approval,
  Campaign,
  Content,
  PublishingProviderTarget,
  PublishingRecord,
  ScheduledPost,
  WorkflowHistory
} from "../../models";
import { AppError } from "../../utils/appError";
import { getConnectedProviderForPublish } from "../integrations/integration.service";
import {
  createNotification,
  notifyWorkspaceReviewers
} from "../notification.service";
import { PublishingError } from "../publishing/publishing.interface";
import { publishingService } from "../publishing/publishing.service";
import { computeNextRetryDate, shouldRetryFailure } from "./retry.service";
import {
  formatDateInTimeZone,
  isValidTimeZone,
  parseScheduledTimeToUtc
} from "./timezone.service";

const STALE_LOCK_MS = 5 * 60 * 1000;

export const scheduleApprovedContent = async (params: {
  workspaceId: string;
  userId: string;
  contentId: string;
  scheduledAt: string;
  timezone?: string;
  targetProvider?: PublishingProviderTarget;
  maxAttempts?: number;
}) => {
  const { workspaceId, userId, contentId, scheduledAt } = params;
  const timezone = params.timezone || "UTC";
  const targetProvider: PublishingProviderTarget = params.targetProvider || "MOCK";

  const content = await Content.findOne({ _id: contentId, workspaceId });
  if (!content) {
    throw new AppError("Content item not found in this workspace", 404);
  }

  const duplicateActive = await ScheduledPost.findOne({
    workspaceId,
    contentId: content._id,
    status: { $in: ["SCHEDULED", "PROCESSING"] }
  });
  if (duplicateActive) {
    throw new AppError(
      "This content item already has an active scheduled job",
      409
    );
  }

  if (content.status !== "APPROVED") {
    throw new AppError(
      `Only APPROVED content can be scheduled. Current status: ${content.status}`,
      400
    );
  }

  if (targetProvider === "LINKEDIN" || targetProvider === "WORDPRESS") {
    await getConnectedProviderForPublish(workspaceId, targetProvider);
  }

  const existingPublished = await PublishingRecord.findOne({
    workspaceId,
    contentId: content._id,
    provider: targetProvider,
    publishingStatus: "PUBLISHED"
  });
  if (existingPublished) {
    throw new AppError(
      `This content has already been published to ${targetProvider}`,
      409
    );
  }

  const scheduledUtc = parseScheduledTimeToUtc(scheduledAt, timezone);
  if (scheduledUtc.getTime() <= Date.now()) {
    throw new AppError("Scheduled time must be in the future", 400);
  }

  const idempotencyKey = `${workspaceId}:${content._id.toString()}:${targetProvider}:${scheduledUtc.toISOString()}`;

  let scheduledPost;
  try {
    scheduledPost = await ScheduledPost.create({
      workspaceId,
      contentId: content._id,
      campaignId: content.campaignId,
      createdBy: userId,
      platform: content.platform,
      targetProvider,
      scheduledAt: scheduledUtc,
      timezone,
      status: "SCHEDULED",
      attempts: 0,
      maxAttempts: params.maxAttempts ?? 3,
      idempotencyKey
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      throw new AppError(
        "Duplicate scheduled job detected for this content and timestamp",
        409
      );
    }
    throw error;
  }

  const previousStatus = content.status;
  content.status = "SCHEDULED";
  content.scheduledFor = scheduledUtc;
  await content.save();

  await WorkflowHistory.create({
    workspaceId,
    contentId: content._id,
    scheduledPostId: scheduledPost._id,
    actorId: userId,
    action: "SCHEDULED",
    fromStatus: previousStatus,
    toStatus: "SCHEDULED",
    note: `Scheduled for ${formatDateInTimeZone(scheduledUtc, timezone)} (${timezone})`,
    metadata: {
      scheduledAtUtc: scheduledUtc.toISOString(),
      timezone
    }
  });

  await createNotification({
    workspaceId,
    userId: content.authorId,
    type: "CONTENT_SCHEDULED",
    title: "Content scheduled",
    message: `"${content.title || content.platform}" scheduled for ${formatDateInTimeZone(scheduledUtc, timezone)}.`,
    relatedContentId: content._id
  });

  return { scheduledPost, content };
};

export const reschedulePost = async (params: {
  scheduledPostId: string;
  workspaceId: string;
  userId: string;
  scheduledAt: string;
  timezone?: string;
}) => {
  const { scheduledPostId, workspaceId, userId, scheduledAt } = params;

  const job = await ScheduledPost.findOne({
    _id: scheduledPostId,
    workspaceId
  });
  if (!job) {
    throw new AppError("Scheduled post not found in this workspace", 404);
  }

  if (job.status !== "SCHEDULED" && job.status !== "FAILED") {
    throw new AppError(
      `Cannot reschedule a job in "${job.status}" status`,
      400
    );
  }

  const nextTimezone = params.timezone || job.timezone || "UTC";
  const nextUtc = parseScheduledTimeToUtc(scheduledAt, nextTimezone);
  if (nextUtc.getTime() <= Date.now()) {
    throw new AppError("Rescheduled time must be in the future", 400);
  }

  const content = await Content.findOne({
    _id: job.contentId,
    workspaceId
  });
  if (!content) {
    throw new AppError("Associated content not found", 404);
  }
  if (content.status === "REJECTED" || content.status === "DRAFT") {
    throw new AppError(
      `Cannot reschedule content in "${content.status}" status`,
      400
    );
  }

  job.scheduledAt = nextUtc;
  job.timezone = nextTimezone;
  job.status = "SCHEDULED";
  job.nextRetryAt = undefined;
  job.lastError = undefined;
  job.lockedAt = null;
  job.lockedBy = null;
  job.idempotencyKey = `${workspaceId}:${content._id.toString()}:${nextUtc.toISOString()}`;
  await job.save();

  const previousStatus = content.status;
  content.status = "SCHEDULED";
  content.scheduledFor = nextUtc;
  await content.save();

  await WorkflowHistory.create({
    workspaceId,
    contentId: content._id,
    scheduledPostId: job._id,
    actorId: userId,
    action: "RESCHEDULED",
    fromStatus: previousStatus,
    toStatus: "SCHEDULED",
    note: `Rescheduled to ${formatDateInTimeZone(nextUtc, nextTimezone)} (${nextTimezone})`,
    metadata: {
      scheduledAtUtc: nextUtc.toISOString(),
      timezone: nextTimezone
    }
  });

  return { scheduledPost: job, content };
};

export const cancelScheduledPost = async (params: {
  scheduledPostId: string;
  workspaceId: string;
  userId: string;
  reason?: string;
}) => {
  const { scheduledPostId, workspaceId, userId, reason } = params;

  const job = await ScheduledPost.findOne({
    _id: scheduledPostId,
    workspaceId
  });
  if (!job) {
    throw new AppError("Scheduled post not found in this workspace", 404);
  }

  if (job.status === "PUBLISHED") {
    throw new AppError("Published posts cannot be cancelled", 400);
  }
  if (job.status === "CANCELLED") {
    throw new AppError("Scheduled post is already cancelled", 409);
  }

  job.status = "CANCELLED";
  job.lockedAt = null;
  job.lockedBy = null;
  if (reason) {
    job.lastError = reason;
  }
  await job.save();

  const content = await Content.findOne({
    _id: job.contentId,
    workspaceId
  });

  if (content && content.status !== "PUBLISHED") {
    const previousStatus = content.status;
    content.status = "CANCELLED";
    content.scheduledFor = undefined;
    await content.save();

    await WorkflowHistory.create({
      workspaceId,
      contentId: content._id,
      scheduledPostId: job._id,
      actorId: userId,
      action: "CANCELLED",
      fromStatus: previousStatus,
      toStatus: "CANCELLED",
      note: reason || "Scheduled publication cancelled"
    });
  }

  return { scheduledPost: job, content };
};

export const listScheduledPosts = async (
  workspaceId: string,
  filters?: { platform?: string; campaignId?: string; status?: string }
) => {
  const query: Record<string, unknown> = { workspaceId };
  if (filters?.platform) query.platform = filters.platform;
  if (filters?.campaignId) query.campaignId = filters.campaignId;
  if (filters?.status) query.status = filters.status;

  return ScheduledPost.find(query)
    .populate("contentId", "title body platform status cta hashtags lastFeedback")
    .populate("campaignId", "title objective")
    .sort({ scheduledAt: 1 });
};

export const getCalendarData = async (params: {
  workspaceId: string;
  platform?: string;
  campaignId?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  timezone?: string;
}) => {
  const { workspaceId, platform, campaignId, status, startDate, endDate } =
    params;
  const timezone = params.timezone || "UTC";
  if (!isValidTimeZone(timezone)) {
    throw new AppError(`Invalid timezone: ${timezone}`, 400);
  }

  const contentQuery: Record<string, unknown> = { workspaceId };
  const scheduleQuery: Record<string, unknown> = { workspaceId };

  if (platform) {
    contentQuery.platform = platform;
    scheduleQuery.platform = platform;
  }
  if (campaignId) {
    contentQuery.campaignId = campaignId;
    scheduleQuery.campaignId = campaignId;
  }
  if (status) {
    contentQuery.status = status;
    scheduleQuery.status = status;
  }

  if (startDate || endDate) {
    const dateRange: Record<string, Date> = {};
    if (startDate) dateRange.$gte = new Date(startDate);
    if (endDate) dateRange.$lte = new Date(endDate);
    scheduleQuery.scheduledAt = dateRange;
  }

  const [scheduledPosts, contents, campaigns] = await Promise.all([
    ScheduledPost.find(scheduleQuery)
      .populate({
        path: "contentId",
        populate: [
          { path: "brandProfileId", select: "brandName" },
          { path: "authorId", select: "firstName lastName email" }
        ]
      })
      .populate("campaignId", "title objective")
      .sort({ scheduledAt: 1 }),
    Content.find(contentQuery)
      .populate("brandProfileId", "brandName")
      .populate("campaignId", "title objective")
      .populate("authorId", "firstName lastName email")
      .sort({ updatedAt: -1 })
      .limit(120),
    Campaign.find({ workspaceId }).select("_id title objective").sort({ updatedAt: -1 })
  ]);

  return {
    timezone,
    scheduledPosts,
    contents,
    campaigns
  };
};

export const getContentWorkflowDetails = async (
  contentId: string,
  workspaceId: string
) => {
  const [content, approvals, history, scheduledPosts, publishingRecords] =
    await Promise.all([
      Content.findOne({ _id: contentId, workspaceId })
        .populate("brandProfileId", "brandName industry")
        .populate("campaignId", "title objective")
        .populate("authorId", "firstName lastName email role"),
      Approval.find({ workspaceId, contentId })
        .populate("submittedBy", "firstName lastName email role")
        .populate("reviewerId", "firstName lastName email role")
        .sort({ version: -1, createdAt: -1 }),
      WorkflowHistory.find({ workspaceId, contentId })
        .populate("actorId", "firstName lastName email role")
        .sort({ createdAt: -1 }),
      ScheduledPost.find({ workspaceId, contentId }).sort({ createdAt: -1 }),
      PublishingRecord.find({ workspaceId, contentId }).sort({ createdAt: -1 })
    ]);

  if (!content) {
    throw new AppError("Content item not found in this workspace", 404);
  }

  return { content, approvals, history, scheduledPosts, publishingRecords };
};

export interface QueueProcessSummary {
  processed: number;
  published: number;
  retried: number;
  failed: number;
}

export const processDueJobs = async (
  workerId = "cron-worker",
  now = new Date()
): Promise<QueueProcessSummary> => {
  const staleThreshold = new Date(now.getTime() - STALE_LOCK_MS);
  const summary: QueueProcessSummary = {
    processed: 0,
    published: 0,
    retried: 0,
    failed: 0
  };

  const candidates = await ScheduledPost.find({
    status: "SCHEDULED",
    $or: [
      { nextRetryAt: { $exists: false }, scheduledAt: { $lte: now } },
      { nextRetryAt: null, scheduledAt: { $lte: now } },
      { nextRetryAt: { $lte: now } }
    ]
  })
    .sort({ scheduledAt: 1 })
    .limit(25)
    .select("_id");

  for (const candidate of candidates) {
    // Atomic claim prevents concurrent workers from picking up the same job twice
    const lockedJob = await ScheduledPost.findOneAndUpdate(
      {
        _id: candidate._id,
        status: "SCHEDULED",
        $or: [{ lockedAt: null }, { lockedAt: { $lt: staleThreshold } }]
      },
      {
        $set: {
          status: "PROCESSING",
          lockedAt: now,
          lockedBy: workerId,
          lastAttemptAt: now
        },
        $inc: { attempts: 1 }
      },
      { new: true }
    );

    if (!lockedJob) {
      continue;
    }

    summary.processed += 1;

    const content = await Content.findOne({
      _id: lockedJob.contentId,
      workspaceId: lockedJob.workspaceId
    });

    if (!content) {
      lockedJob.status = "FAILED";
      lockedJob.lastError = "Associated content document missing";
      lockedJob.lockedAt = null;
      lockedJob.lockedBy = null;
      await lockedJob.save();
      summary.failed += 1;
      continue;
    }

    // Safety guard: never publish unapproved/draft/rejected content
    if (content.status !== "SCHEDULED" && content.status !== "APPROVED") {
      lockedJob.status = "CANCELLED";
      lockedJob.lastError = `Aborted publishing: content status is ${content.status}`;
      lockedJob.lockedAt = null;
      lockedJob.lockedBy = null;
      await lockedJob.save();
      continue;
    }

    try {
      const targetProvider: PublishingProviderTarget =
        lockedJob.targetProvider || "MOCK";

      const result = await publishingService.publish({
        workspaceId: lockedJob.workspaceId.toString(),
        contentId: content._id.toString(),
        scheduledPostId: lockedJob._id.toString(),
        platform: lockedJob.platform,
        targetProvider,
        title: content.title,
        seoTitle: content.seoTitle,
        metaDescription: content.metaDescription,
        introduction: content.introduction,
        body: content.body,
        conclusion: content.conclusion,
        hashtags: content.hashtags,
        tags: content.tags,
        keywords: content.keywords,
        cta: content.cta,
        imageUrl: content.imageUrl,
        idempotencyKey: lockedJob.idempotencyKey
      });

      lockedJob.status = "PUBLISHED";
      lockedJob.publishedAt = result.publishedAt;
      lockedJob.externalPostId = result.externalPostId;
      lockedJob.externalPostUrl = result.externalPostUrl;
      lockedJob.providerName = result.providerName;
      lockedJob.lastError = undefined;
      lockedJob.nextRetryAt = undefined;
      lockedJob.lockedAt = null;
      lockedJob.lockedBy = null;
      await lockedJob.save();

      await PublishingRecord.create({
        workspaceId: lockedJob.workspaceId,
        contentId: content._id,
        scheduledPostId: lockedJob._id,
        publishedBy: lockedJob.createdBy,
        provider: targetProvider,
        externalAccountId: result.externalAccountId,
        externalPostId: result.externalPostId,
        externalPostUrl: result.externalPostUrl,
        publishingStatus: "PUBLISHED",
        publishedAt: result.publishedAt,
        attemptCount: lockedJob.attempts,
        isSimulated: result.isSimulated,
        idempotencyKey: lockedJob.idempotencyKey
      });

      const previousStatus = content.status;
      content.status = "PUBLISHED";
      content.publishedAt = result.publishedAt;
      content.externalPostId = result.externalPostId;
      content.externalPostUrl = result.externalPostUrl;
      content.publishedProvider = result.providerName;
      await content.save();

      await WorkflowHistory.create({
        workspaceId: lockedJob.workspaceId,
        contentId: content._id,
        scheduledPostId: lockedJob._id,
        action: "PUBLISHED",
        fromStatus: previousStatus,
        toStatus: "PUBLISHED",
        note: result.message,
        metadata: {
          providerName: result.providerName,
          isSimulated: result.isSimulated,
          externalPostId: result.externalPostId,
          externalPostUrl: result.externalPostUrl,
          attempt: lockedJob.attempts
        }
      });

      await createNotification({
        workspaceId: lockedJob.workspaceId,
        userId: content.authorId,
        type: "PUBLISH_SUCCEEDED",
        title: "Post published",
        message: `"${content.title || content.platform}" published via ${result.providerName}${result.isSimulated ? " (simulated)" : ""}.`,
        relatedContentId: content._id
      });

      summary.published += 1;
    } catch (error) {
      const isTransient =
        error instanceof PublishingError ? error.isTransient : true;
      const errorMessage =
        error instanceof Error ? error.message : "Unknown publishing error";

      const retryAllowed = shouldRetryFailure({
        attempts: lockedJob.attempts,
        maxAttempts: lockedJob.maxAttempts,
        isTransient
      });

      if (retryAllowed) {
        const nextRetry = computeNextRetryDate(lockedJob.attempts, undefined, now);
        lockedJob.status = "SCHEDULED";
        lockedJob.nextRetryAt = nextRetry;
        lockedJob.lastError = errorMessage;
        lockedJob.lockedAt = null;
        lockedJob.lockedBy = null;
        await lockedJob.save();

        await WorkflowHistory.create({
          workspaceId: lockedJob.workspaceId,
          contentId: content._id,
          scheduledPostId: lockedJob._id,
          action: "PUBLISHING_ATTEMPT",
          fromStatus: content.status,
          toStatus: content.status,
          note: `Attempt ${lockedJob.attempts} failed (${errorMessage}); retry scheduled for ${nextRetry.toISOString()}`
        });

        summary.retried += 1;
      } else {
        lockedJob.status = "FAILED";
        lockedJob.lastError = errorMessage;
        lockedJob.nextRetryAt = undefined;
        lockedJob.lockedAt = null;
        lockedJob.lockedBy = null;
        await lockedJob.save();

        await PublishingRecord.create({
          workspaceId: lockedJob.workspaceId,
          contentId: content._id,
          scheduledPostId: lockedJob._id,
          publishedBy: lockedJob.createdBy,
          provider: lockedJob.targetProvider || "MOCK",
          publishingStatus: "FAILED",
          attemptCount: lockedJob.attempts,
          lastError: errorMessage,
          isSimulated: (lockedJob.targetProvider || "MOCK") === "MOCK",
          idempotencyKey: lockedJob.idempotencyKey
        });

        const previousStatus = content.status;
        content.status = "FAILED";
        await content.save();

        await WorkflowHistory.create({
          workspaceId: lockedJob.workspaceId,
          contentId: content._id,
          scheduledPostId: lockedJob._id,
          action: "FAILED",
          fromStatus: previousStatus,
          toStatus: "FAILED",
          note: `Publishing failed permanently after ${lockedJob.attempts} attempt(s): ${errorMessage}`
        });

        await Promise.all([
          createNotification({
            workspaceId: lockedJob.workspaceId,
            userId: content.authorId,
            type: "PUBLISH_FAILED",
            title: "Publishing failed",
            message: `"${content.title || content.platform}" failed to publish: ${errorMessage}`,
            relatedContentId: content._id
          }),
          notifyWorkspaceReviewers({
            workspaceId: lockedJob.workspaceId,
            excludeUserId: content.authorId,
            type: "PUBLISH_FAILED",
            title: "Scheduled publish failed",
            message: `"${content.title || content.platform}" failed after ${lockedJob.attempts} attempt(s): ${errorMessage}`,
            relatedContentId: content._id
          })
        ]);

        summary.failed += 1;
      }
    }
  }

  return summary;
};
