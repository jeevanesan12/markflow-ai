import mongoose, { Document, Schema, Types } from "mongoose";

export interface IContentHeading {
  level: "H2" | "H3";
  text: string;
}

export type ContentWorkflowStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "REVISION_REQUESTED"
  | "SCHEDULED"
  | "PUBLISHED"
  | "FAILED"
  | "CANCELLED";

export interface IContent extends Document {
  workspaceId: Types.ObjectId;
  campaignId?: Types.ObjectId;
  brandProfileId: Types.ObjectId;
  authorId: Types.ObjectId;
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
  keywords: string[];
  tags: string[];
  hashtags: string[];
  language: "English" | "Tamil" | "Hindi";
  wordCount?: number;
  estimatedReadingMinutes?: number;
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
  status: ContentWorkflowStatus;
  latestApprovalId?: Types.ObjectId;
  lastFeedback?: string;
  scheduledFor?: Date;
  publishedAt?: Date;
  externalPostId?: string;
  externalPostUrl?: string;
  publishedProvider?: string;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const contentSchema = new Schema<IContent>(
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
    brandProfileId: {
      type: Schema.Types.ObjectId,
      ref: "BrandProfile",
      required: true
    },
    authorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    platform: {
      type: String,
      enum: ["LINKEDIN", "INSTAGRAM", "FACEBOOK", "TWITTER", "BLOG", "PROMO"],
      required: true
    },
    contentType: {
      type: String,
      trim: true,
      default: "POST"
    },
    title: {
      type: String,
      trim: true
    },
    body: {
      type: String,
      required: true
    },
    seoTitle: {
      type: String,
      trim: true
    },
    metaDescription: {
      type: String,
      trim: true
    },
    introduction: {
      type: String,
      trim: true
    },
    headings: {
      type: [
        {
          level: { type: String, enum: ["H2", "H3"], required: true },
          text: { type: String, required: true, trim: true }
        }
      ],
      default: []
    },
    conclusion: {
      type: String,
      trim: true
    },
    cta: {
      type: String,
      trim: true
    },
    keywords: {
      type: [String],
      default: []
    },
    tags: {
      type: [String],
      default: []
    },
    hashtags: {
      type: [String],
      default: []
    },
    language: {
      type: String,
      enum: ["English", "Tamil", "Hindi"],
      default: "English"
    },
    wordCount: {
      type: Number,
      default: 0
    },
    estimatedReadingMinutes: {
      type: Number,
      default: 1
    },
    aiProvider: {
      type: String,
      enum: ["groq", "fallback", "manual"],
      default: "manual"
    },
    aiModel: {
      type: String,
      trim: true,
      default: ""
    },
    status: {
      type: String,
      enum: [
        "DRAFT",
        "IN_REVIEW",
        "APPROVED",
        "REJECTED",
        "REVISION_REQUESTED",
        "SCHEDULED",
        "PUBLISHED",
        "FAILED",
        "CANCELLED"
      ],
      default: "DRAFT"
    },
    latestApprovalId: {
      type: Schema.Types.ObjectId,
      ref: "Approval"
    },
    lastFeedback: {
      type: String,
      trim: true
    },
    scheduledFor: {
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
    publishedProvider: {
      type: String,
      trim: true
    },
    imageUrl: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

contentSchema.index({ workspaceId: 1, status: 1 });
contentSchema.index({ workspaceId: 1, campaignId: 1, createdAt: -1 });

export const Content = mongoose.model<IContent>("Content", contentSchema);
