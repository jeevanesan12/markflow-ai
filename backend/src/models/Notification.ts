import mongoose, { Document, Schema, Types } from "mongoose";

export type NotificationType =
  | "CONTENT_SUBMITTED"
  | "CONTENT_APPROVED"
  | "CONTENT_REJECTED"
  | "REVISION_REQUESTED"
  | "CONTENT_SCHEDULED"
  | "PUBLISH_SUCCEEDED"
  | "PUBLISH_FAILED";

export interface INotification extends Document {
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedContentId?: Types.ObjectId;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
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
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: [
        "CONTENT_SUBMITTED",
        "CONTENT_APPROVED",
        "CONTENT_REJECTED",
        "REVISION_REQUESTED",
        "CONTENT_SCHEDULED",
        "PUBLISH_SUCCEEDED",
        "PUBLISH_FAILED"
      ],
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    relatedContentId: {
      type: Schema.Types.ObjectId,
      ref: "Content"
    },
    isRead: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

notificationSchema.index({
  workspaceId: 1,
  userId: 1,
  isRead: 1,
  createdAt: -1
});

export const Notification = mongoose.model<INotification>(
  "Notification",
  notificationSchema
);
