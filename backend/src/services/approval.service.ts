import {
  Approval,
  Content,
  ScheduledPost,
  WorkflowHistory
} from "../models";
import { AppError } from "../utils/appError";
import {
  createNotification,
  notifyWorkspaceReviewers
} from "./notification.service";

const SUBMITTABLE_STATUSES = new Set([
  "DRAFT",
  "REJECTED",
  "REVISION_REQUESTED"
]);

export const submitForApproval = async (params: {
  workspaceId: string;
  contentId: string;
  userId: string;
  note?: string;
}) => {
  const { workspaceId, contentId, userId, note } = params;

  const content = await Content.findOne({ _id: contentId, workspaceId });
  if (!content) {
    throw new AppError("Content item not found in this workspace", 404);
  }

  if (!SUBMITTABLE_STATUSES.has(content.status)) {
    throw new AppError(
      `Content in "${content.status}" status cannot be submitted for approval`,
      400
    );
  }

  const existingPending = await Approval.findOne({
    workspaceId,
    contentId,
    status: "PENDING"
  });
  if (existingPending) {
    throw new AppError(
      "This content item already has a pending approval request",
      409
    );
  }

  const previousStatus = content.status;
  const priorCount = await Approval.countDocuments({ workspaceId, contentId });

  const approval = await Approval.create({
    workspaceId,
    contentId: content._id,
    submittedBy: userId,
    status: "PENDING",
    feedback: note || "",
    version: priorCount + 1,
    submittedAt: new Date()
  });

  content.status = "IN_REVIEW";
  content.latestApprovalId = approval._id;
  await content.save();

  await WorkflowHistory.create({
    workspaceId,
    contentId: content._id,
    approvalId: approval._id,
    actorId: userId,
    action: priorCount > 0 ? "RESUBMITTED" : "SUBMITTED",
    fromStatus: previousStatus,
    toStatus: "IN_REVIEW",
    note: note || "Submitted for editorial approval"
  });

  await notifyWorkspaceReviewers({
    workspaceId,
    excludeUserId: userId,
    type: "CONTENT_SUBMITTED",
    title: "Content awaiting approval",
    message: `"${content.title || content.platform}" was submitted for review.`,
    relatedContentId: content._id
  });

  return { approval, content };
};

export const listPendingApprovals = async (workspaceId: string) => {
  return Approval.find({ workspaceId, status: "PENDING" })
    .populate({
      path: "contentId",
      populate: [
        { path: "brandProfileId", select: "brandName industry" },
        { path: "campaignId", select: "title objective" },
        { path: "authorId", select: "firstName lastName email role" }
      ]
    })
    .populate("submittedBy", "firstName lastName email role")
    .sort({ submittedAt: 1 });
};

export const listApprovalHistory = async (
  workspaceId: string,
  contentId?: string
) => {
  const approvalQuery: Record<string, unknown> = { workspaceId };
  const historyQuery: Record<string, unknown> = { workspaceId };
  if (contentId) {
    approvalQuery.contentId = contentId;
    historyQuery.contentId = contentId;
  }

  const [approvals, history] = await Promise.all([
    Approval.find(approvalQuery)
      .populate("contentId", "title platform status")
      .populate("submittedBy", "firstName lastName email role")
      .populate("reviewerId", "firstName lastName email role")
      .sort({ createdAt: -1 })
      .limit(100),
    WorkflowHistory.find(historyQuery)
      .populate("contentId", "title platform status")
      .populate("actorId", "firstName lastName email role")
      .sort({ createdAt: -1 })
      .limit(150)
  ]);

  return { approvals, history };
};

export const getApprovalDetails = async (
  approvalId: string,
  workspaceId: string
) => {
  const approval = await Approval.findOne({ _id: approvalId, workspaceId })
    .populate({
      path: "contentId",
      populate: [
        { path: "brandProfileId", select: "brandName industry" },
        { path: "campaignId", select: "title objective" },
        { path: "authorId", select: "firstName lastName email role" }
      ]
    })
    .populate("submittedBy", "firstName lastName email role")
    .populate("reviewerId", "firstName lastName email role");

  if (!approval) {
    throw new AppError("Approval record not found in this workspace", 404);
  }

  const contentId =
    typeof approval.contentId === "object" && "_id" in approval.contentId
      ? approval.contentId._id
      : approval.contentId;

  const [history, scheduledPosts] = await Promise.all([
    WorkflowHistory.find({ workspaceId, contentId })
      .populate("actorId", "firstName lastName email role")
      .sort({ createdAt: -1 }),
    ScheduledPost.find({ workspaceId, contentId }).sort({ createdAt: -1 })
  ]);

  return { approval, history, scheduledPosts };
};

const validateReviewerAction = async (
  approvalId: string,
  workspaceId: string,
  reviewerId: string
) => {
  const existing = await Approval.findOne({ _id: approvalId, workspaceId });
  if (!existing) {
    throw new AppError("Approval record not found in this workspace", 404);
  }

  const content = await Content.findOne({
    _id: existing.contentId,
    workspaceId
  });
  if (!content) {
    throw new AppError("Associated content item not found", 404);
  }

  if (
    existing.submittedBy.toString() === reviewerId ||
    content.authorId.toString() === reviewerId
  ) {
    throw new AppError(
      "Self-approval violation: users cannot review content they authored or submitted",
      403
    );
  }

  if (existing.status !== "PENDING") {
    throw new AppError(
      `This approval request has already been processed (${existing.status})`,
      409
    );
  }

  return { existing, content };
};

export const approveContent = async (params: {
  approvalId: string;
  workspaceId: string;
  reviewerId: string;
  feedback?: string;
}) => {
  const { approvalId, workspaceId, reviewerId, feedback } = params;
  const { content } = await validateReviewerAction(
    approvalId,
    workspaceId,
    reviewerId
  );

  // Atomic update prevents concurrent double-approval race conditions
  const updatedApproval = await Approval.findOneAndUpdate(
    { _id: approvalId, workspaceId, status: "PENDING" },
    {
      $set: {
        status: "APPROVED",
        reviewerId,
        feedback: feedback || "",
        reviewedAt: new Date()
      }
    },
    { new: true }
  );

  if (!updatedApproval) {
    throw new AppError(
      "This approval request was already processed concurrently",
      409
    );
  }

  const previousStatus = content.status;
  content.status = "APPROVED";
  content.lastFeedback = feedback || "";
  content.latestApprovalId = updatedApproval._id;
  await content.save();

  await WorkflowHistory.create({
    workspaceId,
    contentId: content._id,
    approvalId: updatedApproval._id,
    actorId: reviewerId,
    action: "APPROVED",
    fromStatus: previousStatus,
    toStatus: "APPROVED",
    note: feedback || "Content approved for scheduling"
  });

  await createNotification({
    workspaceId,
    userId: updatedApproval.submittedBy,
    type: "CONTENT_APPROVED",
    title: "Content approved",
    message: `"${content.title || content.platform}" was approved and is ready to schedule.`,
    relatedContentId: content._id
  });

  return { approval: updatedApproval, content };
};

export const rejectContent = async (params: {
  approvalId: string;
  workspaceId: string;
  reviewerId: string;
  feedback: string;
}) => {
  const { approvalId, workspaceId, reviewerId, feedback } = params;
  if (!feedback || feedback.trim().length < 3) {
    throw new AppError("Mandatory feedback is required when rejecting content", 400);
  }

  const { content } = await validateReviewerAction(
    approvalId,
    workspaceId,
    reviewerId
  );

  const updatedApproval = await Approval.findOneAndUpdate(
    { _id: approvalId, workspaceId, status: "PENDING" },
    {
      $set: {
        status: "REJECTED",
        reviewerId,
        feedback: feedback.trim(),
        reviewedAt: new Date()
      }
    },
    { new: true }
  );

  if (!updatedApproval) {
    throw new AppError(
      "This approval request was already processed concurrently",
      409
    );
  }

  const previousStatus = content.status;
  content.status = "REJECTED";
  content.lastFeedback = feedback.trim();
  content.latestApprovalId = updatedApproval._id;
  await content.save();

  await WorkflowHistory.create({
    workspaceId,
    contentId: content._id,
    approvalId: updatedApproval._id,
    actorId: reviewerId,
    action: "REJECTED",
    fromStatus: previousStatus,
    toStatus: "REJECTED",
    note: feedback.trim()
  });

  await createNotification({
    workspaceId,
    userId: updatedApproval.submittedBy,
    type: "CONTENT_REJECTED",
    title: "Content rejected",
    message: `"${content.title || content.platform}" was rejected: ${feedback.trim()}`,
    relatedContentId: content._id
  });

  return { approval: updatedApproval, content };
};

export const requestRevision = async (params: {
  approvalId: string;
  workspaceId: string;
  reviewerId: string;
  feedback: string;
}) => {
  const { approvalId, workspaceId, reviewerId, feedback } = params;
  if (!feedback || feedback.trim().length < 3) {
    throw new AppError(
      "Feedback is required when requesting revisions",
      400
    );
  }

  const { content } = await validateReviewerAction(
    approvalId,
    workspaceId,
    reviewerId
  );

  const updatedApproval = await Approval.findOneAndUpdate(
    { _id: approvalId, workspaceId, status: "PENDING" },
    {
      $set: {
        status: "REVISION_REQUESTED",
        reviewerId,
        feedback: feedback.trim(),
        reviewedAt: new Date()
      }
    },
    { new: true }
  );

  if (!updatedApproval) {
    throw new AppError(
      "This approval request was already processed concurrently",
      409
    );
  }

  const previousStatus = content.status;
  content.status = "REVISION_REQUESTED";
  content.lastFeedback = feedback.trim();
  content.latestApprovalId = updatedApproval._id;
  await content.save();

  await WorkflowHistory.create({
    workspaceId,
    contentId: content._id,
    approvalId: updatedApproval._id,
    actorId: reviewerId,
    action: "REVISION_REQUESTED",
    fromStatus: previousStatus,
    toStatus: "REVISION_REQUESTED",
    note: feedback.trim()
  });

  await createNotification({
    workspaceId,
    userId: updatedApproval.submittedBy,
    type: "REVISION_REQUESTED",
    title: "Revisions requested",
    message: `Revisions requested on "${content.title || content.platform}": ${feedback.trim()}`,
    relatedContentId: content._id
  });

  return { approval: updatedApproval, content };
};

export const resubmitApproval = async (params: {
  approvalId: string;
  workspaceId: string;
  userId: string;
  note?: string;
}) => {
  const { approvalId, workspaceId, userId, note } = params;

  const priorApproval = await Approval.findOne({
    _id: approvalId,
    workspaceId
  });
  if (!priorApproval) {
    throw new AppError("Approval record not found in this workspace", 404);
  }

  if (
    priorApproval.status !== "REJECTED" &&
    priorApproval.status !== "REVISION_REQUESTED"
  ) {
    throw new AppError(
      "Only rejected or revision-requested items can be resubmitted",
      400
    );
  }

  return submitForApproval({
    workspaceId,
    contentId: priorApproval.contentId.toString(),
    userId,
    note: note || "Resubmitted after addressing reviewer feedback"
  });
};
