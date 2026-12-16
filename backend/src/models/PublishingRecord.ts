import mongoose, { Document, Schema, Types } from "mongoose";

export type PublishingProviderTarget = "LINKEDIN" | "WORDPRESS" | "MOCK";

export interface IPublishingRecord extends Document {
  workspaceId: Types.ObjectId;
  contentId: Types.ObjectId;
  scheduledPostId?: Types.ObjectId;
  publishedBy?: Types.ObjectId;
  provider: PublishingProviderTarget;
  externalAccountId?: string;
  externalPostId?: string;
  externalPostUrl?: string;
  publishingStatus: "PENDING" | "PUBLISHED" | "FAILED";
  publishedAt?: Date;
  attemptCount: number;
  lastError?: string;
  isSimulated: boolean;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const publishingRecordSchema = new Schema<IPublishingRecord>(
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
    scheduledPostId: {
      type: Schema.Types.ObjectId,
      ref: "ScheduledPost"
    },
    publishedBy: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    provider: {
      type: String,
      enum: ["LINKEDIN", "WORDPRESS", "MOCK"],
      required: true
    },
    externalAccountId: {
      type: String,
      trim: true
    },
    externalPostId: {
      type: String,
      trim: true
    },
    externalPostUrl: {
      type: String,
      trim: true
    },
    publishingStatus: {
      type: String,
      enum: ["PENDING", "PUBLISHED", "FAILED"],
      default: "PENDING"
    },
    publishedAt: {
      type: Date
    },
    attemptCount: {
      type: Number,
      default: 1,
      min: 1
    },
    lastError: {
      type: String,
      trim: true
    },
    isSimulated: {
      type: Boolean,
      default: false
    },
    idempotencyKey: {
      type: String,
      required: true,
      index: true
    }
  },
  { timestamps: true }
);

publishingRecordSchema.index({ workspaceId: 1, contentId: 1, createdAt: -1 });

export const PublishingRecord = mongoose.model<IPublishingRecord>(
  "PublishingRecord",
  publishingRecordSchema
);
