import { Types } from "mongoose";
import { Notification, NotificationType, User } from "../models";
import { USER_ROLES } from "../types/auth.types";
import { AppError } from "../utils/appError";

export const createNotification = async (params: {
  workspaceId: string | Types.ObjectId;
  userId: string | Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedContentId?: string | Types.ObjectId;
}) => {
  return Notification.create({
    workspaceId: params.workspaceId,
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    relatedContentId: params.relatedContentId
  });
};

export const notifyWorkspaceReviewers = async (params: {
  workspaceId: string | Types.ObjectId;
  excludeUserId?: string | Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedContentId?: string | Types.ObjectId;
}) => {
  const reviewers = await User.find({
    workspaceId: params.workspaceId,
    isActive: true,
    role: { $in: [USER_ROLES.ADMIN, USER_ROLES.MARKETING_MANAGER] }
  }).select("_id");

  const excludeStr = params.excludeUserId?.toString();
  const recipients = reviewers.filter((u) => u._id.toString() !== excludeStr);

  if (recipients.length === 0) return [];

  return Notification.insertMany(
    recipients.map((user) => ({
      workspaceId: params.workspaceId,
      userId: user._id,
      type: params.type,
      title: params.title,
      message: params.message,
      relatedContentId: params.relatedContentId
    }))
  );
};

export const listUserNotifications = async (
  workspaceId: string,
  userId: string
) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ workspaceId, userId })
      .sort({ createdAt: -1 })
      .limit(40),
    Notification.countDocuments({ workspaceId, userId, isRead: false })
  ]);

  return { notifications, unreadCount };
};

export const markNotificationRead = async (
  notificationId: string,
  workspaceId: string,
  userId: string
) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, workspaceId, userId },
    { $set: { isRead: true } },
    { new: true }
  );

  if (!notification) {
    throw new AppError("Notification not found", 404);
  }

  return notification;
};

export const markAllNotificationsRead = async (
  workspaceId: string,
  userId: string
) => {
  const result = await Notification.updateMany(
    { workspaceId, userId, isRead: false },
    { $set: { isRead: true } }
  );

  return { modifiedCount: result.modifiedCount };
};
