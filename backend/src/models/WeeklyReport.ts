import mongoose, { Document, Schema, Types } from "mongoose";

export interface IWeeklyReport extends Document {
  workspaceId: Types.ObjectId;
  createdBy: Types.ObjectId;
  periodStart: Date;
  periodEnd: Date;
  metricsSnapshot: Record<string, unknown>;
  summaryNarrative: string;
  successfulActivities: string[];
  areasForImprovement: string[];
  suggestedNextActions: string[];
  aiProvider: "groq" | "fallback";
  aiModel: string;
  createdAt: Date;
  updatedAt: Date;
}

const weeklyReportSchema = new Schema<IWeeklyReport>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    periodStart: {
      type: Date,
      required: true
    },
    periodEnd: {
      type: Date,
      required: true
    },
    metricsSnapshot: {
      type: Schema.Types.Mixed,
      required: true
    },
    summaryNarrative: {
      type: String,
      required: true,
      trim: true
    },
    successfulActivities: {
      type: [String],
      default: []
    },
    areasForImprovement: {
      type: [String],
      default: []
    },
    suggestedNextActions: {
      type: [String],
      default: []
    },
    aiProvider: {
      type: String,
      enum: ["groq", "fallback"],
      required: true
    },
    aiModel: {
      type: String,
      required: true,
      trim: true
    }
  },
  { timestamps: true }
);

weeklyReportSchema.index({ workspaceId: 1, createdAt: -1 });

export const WeeklyReport = mongoose.model<IWeeklyReport>(
  "WeeklyReport",
  weeklyReportSchema
);
