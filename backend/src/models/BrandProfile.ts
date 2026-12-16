import mongoose, { Document, Schema, Types } from "mongoose";

export interface IBrandProfile extends Document {
  workspaceId: Types.ObjectId;
  createdBy: Types.ObjectId;
  brandName: string;
  industry: string;
  brandDescription: string;
  targetAudience: string;
  brandPersonality: string[];
  communicationTone: string;
  preferredWritingStyle: string;
  productsAndServices: string[];
  preferredHashtags: string[];
  prohibitedHashtags: string[];
  wordsToAvoid: string[];
  brandWebsite?: string;
  createdAt: Date;
  updatedAt: Date;
}

const brandProfileSchema = new Schema<IBrandProfile>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: [true, "Workspace ID is required"],
      index: true
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator user ID is required"]
    },
    brandName: {
      type: String,
      required: [true, "Brand name is required"],
      trim: true,
      maxlength: [100, "Brand name must not exceed 100 characters"]
    },
    industry: {
      type: String,
      required: [true, "Industry is required"],
      trim: true,
      maxlength: [100, "Industry must not exceed 100 characters"]
    },
    brandDescription: {
      type: String,
      required: [true, "Brand description is required"],
      trim: true,
      maxlength: [2000, "Brand description must not exceed 2000 characters"]
    },
    targetAudience: {
      type: String,
      required: [true, "Target audience is required"],
      trim: true,
      maxlength: [1000, "Target audience must not exceed 1000 characters"]
    },
    brandPersonality: {
      type: [String],
      default: []
    },
    communicationTone: {
      type: String,
      required: [true, "Communication tone is required"],
      trim: true,
      maxlength: [200, "Communication tone must not exceed 200 characters"]
    },
    preferredWritingStyle: {
      type: String,
      required: [true, "Preferred writing style is required"],
      trim: true,
      maxlength: [200, "Preferred writing style must not exceed 200 characters"]
    },
    productsAndServices: {
      type: [String],
      default: []
    },
    preferredHashtags: {
      type: [String],
      default: []
    },
    prohibitedHashtags: {
      type: [String],
      default: []
    },
    wordsToAvoid: {
      type: [String],
      default: []
    },
    brandWebsite: {
      type: String,
      trim: true,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

brandProfileSchema.index({ workspaceId: 1, brandName: 1 });

export const BrandProfile = mongoose.model<IBrandProfile>(
  "BrandProfile",
  brandProfileSchema
);
