import mongoose, { Document, Schema, Types } from "mongoose";

export interface ICampaign extends Document {
  workspaceId: Types.ObjectId;
  brandProfileId: Types.ObjectId;
  createdBy: Types.ObjectId;
  title: string;
  objective: string;
  productOrService?: string;
  targetAudience?: string;
  description?: string;
  mainMessage?: string;
  preferredPlatforms: string[];
  tone?: string;
  callToAction?: string;
  keywords: string[];
  concept?: string;
  headline?: string;
  mainMarketingMessage?: string;
  audienceInsights?: string;
  contentAngles: string[];
  ctaSuggestions: string[];
  generatedKeywords: string[];
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
  status: "DRAFT" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<ICampaign>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },
    brandProfileId: {
      type: Schema.Types.ObjectId,
      ref: "BrandProfile",
      required: true,
      index: true
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140
    },
    objective: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    productOrService: {
      type: String,
      trim: true,
      default: ""
    },
    targetAudience: {
      type: String,
      trim: true,
      default: ""
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    mainMessage: {
      type: String,
      trim: true,
      default: ""
    },
    preferredPlatforms: {
      type: [String],
      default: []
    },
    tone: {
      type: String,
      trim: true,
      default: ""
    },
    callToAction: {
      type: String,
      trim: true,
      default: ""
    },
    keywords: {
      type: [String],
      default: []
    },
    concept: {
      type: String,
      trim: true,
      default: ""
    },
    headline: {
      type: String,
      trim: true,
      default: ""
    },
    mainMarketingMessage: {
      type: String,
      trim: true,
      default: ""
    },
    audienceInsights: {
      type: String,
      trim: true,
      default: ""
    },
    contentAngles: {
      type: [String],
      default: []
    },
    ctaSuggestions: {
      type: [String],
      default: []
    },
    generatedKeywords: {
      type: [String],
      default: []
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
      enum: ["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"],
      default: "DRAFT"
    }
  },
  { timestamps: true }
);

campaignSchema.index({ workspaceId: 1, status: 1 });
campaignSchema.index({ workspaceId: 1, createdAt: -1 });

export const Campaign = mongoose.model<ICampaign>("Campaign", campaignSchema);
