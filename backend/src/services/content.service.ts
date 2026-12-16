import {
  BrandProfile,
  Campaign,
  Content,
  IContentHeading,
  ScheduledPost,
  WorkflowHistory
} from "../models";
import { AppError } from "../utils/appError";

export interface ContentInput {
  brandProfileId: string;
  campaignId?: string;
  platform: "LINKEDIN" | "INSTAGRAM" | "FACEBOOK" | "TWITTER" | "BLOG" | "PROMO";
  contentType?: string;
  title?: string;
  body: string;
  seoTitle?: string;
  metaDescription?: string;
  introduction?: string;
  headings?: IContentHeading[];
  conclusion?: string;
  cta?: string;
  keywords?: string[];
  tags?: string[];
  hashtags?: string[];
  language?: "English" | "Tamil" | "Hindi";
  imageUrl?: string;
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
}

const computeTextStats = (body: string, intro?: string, conclusion?: string) => {
  const full = [intro || "", body, conclusion || ""].join(" ").trim();
  const wordCount = full ? full.split(/\s+/).filter(Boolean).length : 0;
  return {
    wordCount,
    estimatedReadingMinutes:
      wordCount > 0 ? Math.max(1, Math.ceil(wordCount / 200)) : 0
  };
};

const verifyWorkspaceDependencies = async (
  workspaceId: string,
  brandProfileId?: string,
  campaignId?: string
) => {
  if (brandProfileId) {
    const brand = await BrandProfile.findOne({
      _id: brandProfileId,
      workspaceId
    });
    if (!brand) {
      throw new AppError("Brand profile not found in this workspace", 404);
    }
  }
  if (campaignId) {
    const campaign = await Campaign.findOne({ _id: campaignId, workspaceId });
    if (!campaign) {
      throw new AppError("Campaign not found in this workspace", 404);
    }
  }
};

export const listContentByWorkspace = async (
  workspaceId: string,
  filters?: { campaignId?: string; platform?: string; status?: string }
) => {
  const query: Record<string, unknown> = { workspaceId };
  if (filters?.campaignId) {
    query.campaignId = filters.campaignId;
  }
  if (filters?.platform) {
    query.platform = filters.platform;
  }
  if (filters?.status) {
    query.status = filters.status;
  }

  return Content.find(query)
    .populate("brandProfileId", "brandName")
    .populate("campaignId", "title")
    .populate("authorId", "firstName lastName email role")
    .sort({ updatedAt: -1 });
};

export const getContentById = async (contentId: string, workspaceId: string) => {
  const item = await Content.findOne({ _id: contentId, workspaceId })
    .populate("brandProfileId", "brandName")
    .populate("campaignId", "title")
    .populate("authorId", "firstName lastName email role");

  if (!item) {
    throw new AppError("Content item not found in this workspace", 404);
  }
  return item;
};

export const createContent = async (
  workspaceId: string,
  userId: string,
  payload: ContentInput
) => {
  await verifyWorkspaceDependencies(
    workspaceId,
    payload.brandProfileId,
    payload.campaignId
  );

  const stats = computeTextStats(
    payload.body,
    payload.introduction,
    payload.conclusion
  );

  const created = await Content.create({
    ...payload,
    ...stats,
    status: "DRAFT",
    workspaceId,
    authorId: userId
  });

  await WorkflowHistory.create({
    workspaceId,
    contentId: created._id,
    actorId: userId,
    action: "DRAFT_CREATED",
    toStatus: "DRAFT",
    note: `Created ${created.platform} draft`
  });

  return created;
};

export const updateContent = async (
  contentId: string,
  workspaceId: string,
  userId: string,
  payload: Partial<ContentInput>
) => {
  await verifyWorkspaceDependencies(
    workspaceId,
    payload.brandProfileId,
    payload.campaignId
  );

  const existing = await Content.findOne({ _id: contentId, workspaceId });
  if (!existing) {
    throw new AppError("Content item not found in this workspace", 404);
  }

  if (existing.status === "PUBLISHED") {
    throw new AppError("Published content cannot be modified", 400);
  }

  if (existing.status === "IN_REVIEW") {
    throw new AppError(
      "Content currently in review cannot be edited until a reviewer completes the review",
      400
    );
  }

  const previousStatus = existing.status;
  const nextBody = payload.body ?? existing.body;
  const nextIntro = payload.introduction ?? existing.introduction;
  const nextConclusion = payload.conclusion ?? existing.conclusion;
  const stats = computeTextStats(nextBody, nextIntro, nextConclusion);

  Object.assign(existing, payload, stats);

  // Rule 6: Editing approved or scheduled content invalidates previous approval and requires a new review
  if (previousStatus === "APPROVED" || previousStatus === "SCHEDULED") {
    existing.status = "DRAFT";
    existing.scheduledFor = undefined;

    await ScheduledPost.updateMany(
      {
        workspaceId,
        contentId: existing._id,
        status: "SCHEDULED"
      },
      {
        $set: {
          status: "CANCELLED",
          lastError: "Cancelled automatically because approved content was edited"
        }
      }
    );

    await WorkflowHistory.create({
      workspaceId,
      contentId: existing._id,
      approvalId: existing.latestApprovalId,
      actorId: userId,
      action: "APPROVAL_INVALIDATED",
      fromStatus: previousStatus,
      toStatus: "DRAFT",
      note: "Previous approval invalidated after content edit; new review required"
    });
  }

  await existing.save();
  return existing;
};

export const deleteContent = async (contentId: string, workspaceId: string) => {
  const item = await Content.findOneAndDelete({ _id: contentId, workspaceId });
  if (!item) {
    throw new AppError("Content item not found in this workspace", 404);
  }
  await ScheduledPost.updateMany(
    { workspaceId, contentId: item._id, status: "SCHEDULED" },
    { $set: { status: "CANCELLED" } }
  );
  return item;
};
