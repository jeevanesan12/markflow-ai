import mongoose, { Document, Schema, Types } from "mongoose";

export type WorkflowActionType =
  | "DRAFT_CREATED"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUESTED"
  | "RESUBMITTED"
  | "APPROVAL_INVALIDATED"
  | "SCHEDULED"
  | "RESCHEDULED"
  | "CANCELLED"
  | "PUBLISHING_ATTEMPT"
  | "PUBLISHED"
  | "FAILED";

export interface IWorkflowHistory extends Document {
  workspaceId: Types.ObjectId;
  contentId: Types.ObjectId;
  approvalId?: Types.ObjectId;
  scheduledPostId?: Types.ObjectId;
  actorId?: Types.ObjectId;
  action: WorkflowActionType;
  fromStatus?: string;
  toStatus: string;
  note?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const workflowHistorySchema = new Schema<IWorkflowHistory>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },
    contentId: {
      type: Schema.Types.ObjectId,
      ref: "Content",
      required: true,
      index: true
    },
    approvalId: {
      type: Schema.Types.ObjectId,
      ref: "Approval"
    },
    scheduledPostId: {
      type: Schema.Types.ObjectId,
      ref: "ScheduledPost"
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    action: {
      type: String,
      enum: [
        "DRAFT_CREATED",
        "SUBMITTED",
        "APPROVED",
        "REJECTED",
        "REVISION_REQUESTED",
        "RESUBMITTED",
        "APPROVAL_INVALIDATED",
        "SCHEDULED",
        "RESCHEDULED",
        "CANCELLED",
        "PUBLISHING_ATTEMPT",
        "PUBLISHED",
        "FAILED"
      ],
      required: true
    },
    fromStatus: {
      type: String,
      trim: true
    },
    toStatus: {
      type: String,
      required: true,
      trim: true
    },
    note: {
      type: String,
      trim: true
    },
    metadata: {
      type: Schema.Types.Mixed
    }
  },
  { timestamps: true }
);

workflowHistorySchema.index({ workspaceId: 1, contentId: 1, createdAt: -1 });
workflowHistorySchema.index({ workspaceId: 1, createdAt: -1 });

export const WorkflowHistory = mongoose.model<IWorkflowHistory>(
  "WorkflowHistory",
  workflowHistorySchema
);
