import mongoose, { Document, Schema, Types } from "mongoose";

export interface IWorkspace extends Document {
  name: string;
  slug: string;
  plan: "FREE" | "PRO" | "ENTERPRISE";
  ownerId?: Types.ObjectId;
  settings: {
    defaultTimezone: string;
    requireApprovalBeforePublish: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    name: {
      type: String,
      required: [true, "Workspace name is required"],
      trim: true,
      minlength: [2, "Workspace name must be at least 2 characters"],
      maxlength: [80, "Workspace name must not exceed 80 characters"]
    },
    slug: {
      type: String,
      required: [true, "Workspace slug is required"],
      unique: true,
      lowercase: true,
      trim: true
    },
    plan: {
      type: String,
      enum: ["FREE", "PRO", "ENTERPRISE"],
      default: "FREE"
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User"
    },
    settings: {
      defaultTimezone: {
        type: String,
        default: "UTC"
      },
      requireApprovalBeforePublish: {
        type: Boolean,
        default: true
      }
    }
  },
  {
    timestamps: true
  }
);

export const Workspace = mongoose.model<IWorkspace>("Workspace", workspaceSchema);
