import { NextFunction, Request, Response } from "express";
import * as analyticsService from "../services/analytics.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const getOverview = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const data = await analyticsService.getWorkspaceAnalyticsOverview({
      workspaceId: req.user.workspaceId,
      startDate:
        typeof req.query.startDate === "string" && req.query.startDate
          ? req.query.startDate
          : undefined,
      endDate:
        typeof req.query.endDate === "string" && req.query.endDate
          ? req.query.endDate
          : undefined,
      campaignId:
        typeof req.query.campaignId === "string" && req.query.campaignId
          ? req.query.campaignId
          : undefined,
      platform:
        typeof req.query.platform === "string" && req.query.platform
          ? req.query.platform
          : undefined,
      status:
        typeof req.query.status === "string" && req.query.status
          ? req.query.status
          : undefined
    });
    sendSuccess(res, 200, "Workspace analytics overview retrieved", data);
  } catch (error) {
    next(error);
  }
};

export const getIntelligence = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const intelligence = await analyticsService.getCampaignIntelligence(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Campaign intelligence calculated", { intelligence });
  } catch (error) {
    next(error);
  }
};

export const syncExternal = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await analyticsService.syncExternalPlatformMetrics(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "External analytics sync completed", result);
  } catch (error) {
    next(error);
  }
};

export const generateWeeklyReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await analyticsService.generateAndSaveWeeklyReport({
      workspaceId: req.user.workspaceId,
      userId: req.user.userId,
      periodStart: req.body?.periodStart,
      periodEnd: req.body?.periodEnd
    });
    sendSuccess(res, 201, "Weekly performance report generated", result);
  } catch (error) {
    next(error);
  }
};

export const listWeeklyReports = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const reports = await analyticsService.listWeeklyReports(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Weekly reports retrieved", { reports });
  } catch (error) {
    next(error);
  }
};

export const getWeeklyReport = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const report = await analyticsService.getWeeklyReportById(
      req.params.id,
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Weekly report retrieved", { report });
  } catch (error) {
    next(error);
  }
};
