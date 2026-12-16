import mongoose, { Document, Schema, Types } from "mongoose";

export type ScheduledPostStatus =
  | "SCHEDULED"
  | "PROCESSING"
  | "PUBLISHED"
  | "FAILED"
  | "CANCELLED";

export interface IScheduledPost extends Document {
  workspaceId: Types.ObjectId;
  contentId: Types.ObjectId;
  campaignId?: Types.ObjectId;
  socialAccountId?: Types.ObjectId;
  createdBy: Types.ObjectId;
  platform: "LINKEDIN" | "INSTAGRAM" | "FACEBOOK" | "TWITTER" | "BLOG" | "PROMO";
  targetProvider: "LINKEDIN" | "WORDPRESS" | "MOCK";
  scheduledAt: Date;
  timezone: string;
  status: ScheduledPostStatus;
  attempts: number;
  maxAttempts: number;
  nextRetryAt?: Date;
  lastError?: string;
  lastAttemptAt?: Date;
  publishedAt?: Date;
  externalPostId?: string;
  externalPostUrl?: string;
  providerName?: string;
  idempotencyKey: string;
  lockedAt?: Date | null;
  lockedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const scheduledPostSchema = new Schema<IScheduledPost>(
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
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign"
    },
    socialAccountId: {
      type: Schema.Types.ObjectId,
      ref: "SocialAccount"
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    platform: {
      type: String,
      enum: ["LINKEDIN", "INSTAGRAM", "FACEBOOK", "TWITTER", "BLOG", "PROMO"],
      required: true
    },
    targetProvider: {
      type: String,
      enum: ["LINKEDIN", "WORDPRESS", "MOCK"],
      default: "MOCK"
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true
    },
    timezone: {
      type: String,
      required: true,
      default: "UTC",
      trim: true
    },
    status: {
      type: String,
      enum: ["SCHEDULED", "PROCESSING", "PUBLISHED", "FAILED", "CANCELLED"],
      default: "SCHEDULED"
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: 1
    },
    nextRetryAt: {
      type: Date
    },
    lastError: {
      type: String,
      trim: true
    },
    lastAttemptAt: {
      type: Date
    },
    publishedAt: {
      type: Date
    },
    externalPostId: {
      type: String,
      trim: true
    },
    externalPostUrl: {
      type: String,
      trim: true
    },
    providerName: {
      type: String,
      trim: true
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true
    },
    lockedAt: {
      type: Date,
      default: null
    },
    lockedBy: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

scheduledPostSchema.index({ workspaceId: 1, status: 1, scheduledAt: 1 });
scheduledPostSchema.index({ status: 1, scheduledAt: 1, nextRetryAt: 1 });

export const ScheduledPost = mongoose.model<IScheduledPost>(
  "ScheduledPost",
  scheduledPostSchema
);
