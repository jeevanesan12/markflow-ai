import mongoose, { Document, Schema, Types } from "mongoose";

export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUESTED"
  | "SUPERSEDED";

export interface IApproval extends Document {
  workspaceId: Types.ObjectId;
  contentId: Types.ObjectId;
  submittedBy: Types.ObjectId;
  reviewerId?: Types.ObjectId;
  status: ApprovalStatus;
  feedback?: string;
  version: number;
  submittedAt: Date;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const approvalSchema = new Schema<IApproval>(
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
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    reviewerId: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    status: {
      type: String,
      enum: [
        "PENDING",
        "APPROVED",
        "REJECTED",
        "REVISION_REQUESTED",
        "SUPERSEDED"
      ],
      default: "PENDING"
    },
    feedback: {
      type: String,
      trim: true,
      default: ""
    },
    version: {
      type: Number,
      default: 1,
      min: 1
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    reviewedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

approvalSchema.index({ workspaceId: 1, status: 1, submittedAt: -1 });
approvalSchema.index({ workspaceId: 1, contentId: 1, createdAt: -1 });

export const Approval = mongoose.model<IApproval>("Approval", approvalSchema);
