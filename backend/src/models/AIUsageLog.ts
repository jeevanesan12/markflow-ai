import mongoose, { Document, Schema, Types } from "mongoose";

export interface IAIUsageLog extends Omit<Document, "model"> {
  workspaceId: Types.ObjectId;
  userId?: Types.ObjectId;
  provider: "groq" | "fallback";
  model: string;
  feature: string;
  requestType: string;
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  estimatedCost: number | null;
  isCostConfigured: boolean;
  status: "SUCCESS" | "FAILED";
  errorCode?: string;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const aiUsageLogSchema = new Schema<IAIUsageLog>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      index: true
    },
    provider: {
      type: String,
      enum: ["groq", "fallback"],
      required: true
    },
    model: {
      type: String,
      required: true,
      trim: true
    },
    feature: {
      type: String,
      required: true,
      trim: true
    },
    requestType: {
      type: String,
      required: true,
      trim: true
    },
    inputTokens: {
      type: Number,
      default: null,
      min: 0
    },
    outputTokens: {
      type: Number,
      default: null,
      min: 0
    },
    totalTokens: {
      type: Number,
      default: null,
      min: 0
    },
    estimatedCost: {
      type: Number,
      default: null,
      min: 0
    },
    isCostConfigured: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ["SUCCESS", "FAILED"],
      required: true
    },
    errorCode: {
      type: String,
      trim: true
    },
    errorMessage: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

aiUsageLogSchema.index({ workspaceId: 1, createdAt: -1 });
aiUsageLogSchema.index({ workspaceId: 1, feature: 1, createdAt: -1 });

export const AIUsageLog = mongoose.model<IAIUsageLog>(
  "AIUsageLog",
  aiUsageLogSchema
);
