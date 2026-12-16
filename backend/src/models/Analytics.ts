import mongoose, { Document, Schema, Types } from "mongoose";

export type AnalyticsSource = "LINKEDIN_API" | "WORDPRESS_API" | "INTERNAL";

export interface IAnalytics extends Document {
  workspaceId: Types.ObjectId;
  campaignId?: Types.ObjectId;
  contentId?: Types.ObjectId;
  platform: "LINKEDIN" | "INSTAGRAM" | "FACEBOOK" | "TWITTER" | "BLOG" | "PROMO";
  externalPostId?: string;
  impressions: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  engagements: number | null;
  clicks: number | null;
  engagementRate: number | null;
  source: AnalyticsSource;
  collectedAt: Date;
  recordedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const analyticsSchema = new Schema<IAnalytics>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: false,
      index: true
    },
    contentId: {
      type: Schema.Types.ObjectId,
      ref: "Content",
      index: true
    },
    platform: {
      type: String,
      enum: ["LINKEDIN", "INSTAGRAM", "FACEBOOK", "TWITTER", "BLOG", "PROMO"],
      required: true
    },
    externalPostId: {
      type: String,
      trim: true
    },
    impressions: { type: Number, default: null, min: 0 },
    reach: { type: Number, default: null, min: 0 },
    likes: { type: Number, default: null, min: 0 },
    comments: { type: Number, default: null, min: 0 },
    shares: { type: Number, default: null, min: 0 },
    engagements: { type: Number, default: null, min: 0 },
    clicks: { type: Number, default: null, min: 0 },
    engagementRate: { type: Number, default: null, min: 0 },
    source: {
      type: String,
      enum: ["LINKEDIN_API", "WORDPRESS_API", "INTERNAL"],
      default: "INTERNAL"
    },
    collectedAt: {
      type: Date,
      default: Date.now
    },
    recordedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

analyticsSchema.index({ workspaceId: 1, campaignId: 1, recordedAt: -1 });
analyticsSchema.index({ workspaceId: 1, contentId: 1, collectedAt: -1 });

export const Analytics = mongoose.model<IAnalytics>("Analytics", analyticsSchema);
export const AnalyticsSnapshot = Analytics;
export type IAnalyticsSnapshot = IAnalytics;
