import mongoose, { Document, Schema, Types } from "mongoose";

export interface ISocialAccount extends Document {
  workspaceId: Types.ObjectId;
  platform: "LINKEDIN" | "TWITTER" | "INSTAGRAM";
  accountName: string;
  accountHandle: string;
  isConnected: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const socialAccountSchema = new Schema<ISocialAccount>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },
    platform: {
      type: String,
      enum: ["LINKEDIN", "TWITTER", "INSTAGRAM"],
      required: true
    },
    accountName: {
      type: String,
      required: true,
      trim: true
    },
    accountHandle: {
      type: String,
      required: true,
      trim: true
    },
    isConnected: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

socialAccountSchema.index({ workspaceId: 1, platform: 1 });

export const SocialAccount = mongoose.model<ISocialAccount>(
  "SocialAccount",
  socialAccountSchema
);
