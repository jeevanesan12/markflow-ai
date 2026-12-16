import {
  Content,
  PublishingProviderTarget,
  PublishingRecord,
  WorkflowHistory
} from "../../models";
import { AppError } from "../../utils/appError";
import { getConnectedProviderForPublish } from "../integrations/integration.service";
import {
  createNotification,
  notifyWorkspaceReviewers
} from "../notification.service";
import { publishingService } from "./publishing.service";

export const publishApprovedContentNow = async (params: {
  workspaceId: string;
  userId: string;
  contentId: string;
  targetProvider: PublishingProviderTarget;
  publishAsDraft?: boolean;
}) => {
  const { workspaceId, userId, contentId, targetProvider, publishAsDraft } =
    params;

  const content = await Content.findOne({ _id: contentId, workspaceId });
  if (!content) {
    throw new AppError("Content item not found in this workspace", 404);
  }

  const existingPublished = await PublishingRecord.findOne({
    workspaceId,
    contentId: content._id,
    provider: targetProvider,
    publishingStatus: "PUBLISHED"
  });
  if (existingPublished) {
    throw new AppError(
      `Content has already been published to ${targetProvider}`,
      409
    );
  }

  if (content.status !== "APPROVED" && content.status !== "FAILED") {
    throw new AppError(
      `Only APPROVED content can be published directly. Current status: ${content.status}`,
      400
    );
  }

  if (targetProvider === "LINKEDIN" || targetProvider === "WORDPRESS") {
    await getConnectedProviderForPublish(workspaceId, targetProvider);
  }

  const idempotencyKey = `immediate:${workspaceId}:${content._id.toString()}:${targetProvider}:${Date.now()}`;
  const priorAttemptCount = await PublishingRecord.countDocuments({
    workspaceId,
    contentId: content._id,
    provider: targetProvider
  });

  try {
    const result = await publishingService.publish({
      workspaceId,
      contentId: content._id.toString(),
      platform: content.platform,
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
      publishAsDraft,
      idempotencyKey
    });

    const record = await PublishingRecord.create({
      workspaceId,
      contentId: content._id,
      publishedBy: userId,
      provider: targetProvider,
      externalAccountId: result.externalAccountId,
      externalPostId: result.externalPostId,
      externalPostUrl: result.externalPostUrl,
      publishingStatus: "PUBLISHED",
      publishedAt: result.publishedAt,
      attemptCount: priorAttemptCount + 1,
      isSimulated: result.isSimulated,
      idempotencyKey
    });

    const previousStatus = content.status;
    content.status = "PUBLISHED";
    content.publishedAt = result.publishedAt;
    content.externalPostId = result.externalPostId;
    content.externalPostUrl = result.externalPostUrl;
    content.publishedProvider = result.providerName;
    await content.save();

    await WorkflowHistory.create({
      workspaceId,
      contentId: content._id,
      actorId: userId,
      action: "PUBLISHED",
      fromStatus: previousStatus,
      toStatus: "PUBLISHED",
      note: result.message,
      metadata: {
        providerName: result.providerName,
        isSimulated: result.isSimulated,
        externalPostId: result.externalPostId,
        externalPostUrl: result.externalPostUrl
      }
    });

    await createNotification({
      workspaceId,
      userId: content.authorId,
      type: "PUBLISH_SUCCEEDED",
      title: "Content published",
      message: `"${content.seoTitle || content.title || content.platform}" published via ${result.providerName}${result.isSimulated ? " (simulated)" : ""}.`,
      relatedContentId: content._id
    });

    return { content, publishingRecord: record, result };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Publishing failed";

    const record = await PublishingRecord.create({
      workspaceId,
      contentId: content._id,
      publishedBy: userId,
      provider: targetProvider,
      publishingStatus: "FAILED",
      attemptCount: priorAttemptCount + 1,
      lastError: errorMessage,
      isSimulated: targetProvider === "MOCK",
      idempotencyKey
    });

    const previousStatus = content.status;
    content.status = "FAILED";
    await content.save();

    await WorkflowHistory.create({
      workspaceId,
      contentId: content._id,
      actorId: userId,
      action: "FAILED",
      fromStatus: previousStatus,
      toStatus: "FAILED",
      note: `${targetProvider} publish failed: ${errorMessage}`
    });

    await Promise.all([
      createNotification({
        workspaceId,
        userId: content.authorId,
        type: "PUBLISH_FAILED",
        title: "Publishing failed",
        message: `"${content.seoTitle || content.title || content.platform}" failed on ${targetProvider}: ${errorMessage}`,
        relatedContentId: content._id
      }),
      notifyWorkspaceReviewers({
        workspaceId,
        excludeUserId: userId,
        type: "PUBLISH_FAILED",
        title: "External publish failed",
        message: `"${content.seoTitle || content.title || content.platform}" failed on ${targetProvider}: ${errorMessage}`,
        relatedContentId: content._id
      })
    ]);

    throw new AppError(errorMessage, 502, [
      { field: "publishingRecordId", message: record._id.toString() }
    ]);
  }
};

export const listPublishingRecords = async (
  workspaceId: string,
  contentId?: string
) => {
  const query: Record<string, unknown> = { workspaceId };
  if (contentId) {
    query.contentId = contentId;
  }
  return PublishingRecord.find(query)
    .populate("contentId", "title seoTitle platform status")
    .sort({ createdAt: -1 })
    .limit(100);
};
