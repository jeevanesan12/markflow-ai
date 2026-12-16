import { NextFunction, Request, Response } from "express";
import * as queueService from "../services/scheduling/publishing-queue.service";
import { triggerSchedulerRunNow } from "../services/scheduling/scheduler.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const createSchedule = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await queueService.scheduleApprovedContent({
      workspaceId: req.user.workspaceId,
      userId: req.user.userId,
      contentId: req.body.contentId,
      scheduledAt: req.body.scheduledAt,
      timezone: req.body.timezone,
      targetProvider: req.body.targetProvider,
      maxAttempts: req.body.maxAttempts
    });
    sendSuccess(res, 201, "Content scheduled successfully", result);
  } catch (error) {
    next(error);
  }
};

export const listSchedules = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const scheduledPosts = await queueService.listScheduledPosts(
      req.user.workspaceId,
      {
        platform:
          typeof req.query.platform === "string" ? req.query.platform : undefined,
        campaignId:
          typeof req.query.campaignId === "string"
            ? req.query.campaignId
            : undefined,
        status:
          typeof req.query.status === "string" ? req.query.status : undefined
      }
    );
    sendSuccess(res, 200, "Scheduled posts retrieved", { scheduledPosts });
  } catch (error) {
    next(error);
  }
};

export const reschedule = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await queueService.reschedulePost({
      scheduledPostId: req.params.id,
      workspaceId: req.user.workspaceId,
      userId: req.user.userId,
      scheduledAt: req.body.scheduledAt,
      timezone: req.body.timezone
    });
    sendSuccess(res, 200, "Scheduled post updated", result);
  } catch (error) {
    next(error);
  }
};

export const cancelSchedule = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await queueService.cancelScheduledPost({
      scheduledPostId: req.params.id,
      workspaceId: req.user.workspaceId,
      userId: req.user.userId,
      reason: req.body?.reason
    });
    sendSuccess(res, 200, "Scheduled post cancelled", result);
  } catch (error) {
    next(error);
  }
};

export const processDue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await triggerSchedulerRunNow();
    sendSuccess(res, 200, "Scheduler queue run completed", result);
  } catch (error) {
    next(error);
  }
};

export const getCalendar = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const data = await queueService.getCalendarData({
      workspaceId: req.user.workspaceId,
      platform:
        typeof req.query.platform === "string" && req.query.platform
          ? req.query.platform
          : undefined,
      campaignId:
        typeof req.query.campaignId === "string" && req.query.campaignId
          ? req.query.campaignId
          : undefined,
      status:
        typeof req.query.status === "string" && req.query.status
          ? req.query.status
          : undefined,
      startDate:
        typeof req.query.startDate === "string" && req.query.startDate
          ? req.query.startDate
          : undefined,
      endDate:
        typeof req.query.endDate === "string" && req.query.endDate
          ? req.query.endDate
          : undefined,
      timezone:
        typeof req.query.timezone === "string" && req.query.timezone
          ? req.query.timezone
          : "UTC"
    });
    sendSuccess(res, 200, "Calendar data retrieved", data);
  } catch (error) {
    next(error);
  }
};

export const getContentWorkflow = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const details = await queueService.getContentWorkflowDetails(
      req.params.id,
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Content workflow details retrieved", details);
  } catch (error) {
    next(error);
  }
};
