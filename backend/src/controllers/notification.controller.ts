import { NextFunction, Request, Response } from "express";
import * as notificationService from "../services/notification.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const listNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const data = await notificationService.listUserNotifications(
      req.user.workspaceId,
      req.user.userId
    );
    sendSuccess(res, 200, "Notifications retrieved", data);
  } catch (error) {
    next(error);
  }
};

export const markRead = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const notification = await notificationService.markNotificationRead(
      req.params.id,
      req.user.workspaceId,
      req.user.userId
    );
    sendSuccess(res, 200, "Notification marked as read", { notification });
  } catch (error) {
    next(error);
  }
};

export const markAllRead = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await notificationService.markAllNotificationsRead(
      req.user.workspaceId,
      req.user.userId
    );
    sendSuccess(res, 200, "All notifications marked as read", result);
  } catch (error) {
    next(error);
  }
};
