import { NextFunction, Request, Response } from "express";
import * as orchestrator from "../services/publishing/publish-orchestrator.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const publishNow = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await orchestrator.publishApprovedContentNow({
      workspaceId: req.user.workspaceId,
      userId: req.user.userId,
      contentId: req.body.contentId,
      targetProvider: req.body.targetProvider,
      publishAsDraft: req.body.publishAsDraft
    });
    sendSuccess(res, 200, "Content published successfully", result);
  } catch (error) {
    next(error);
  }
};

export const getRecords = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const contentId =
      typeof req.query.contentId === "string" ? req.query.contentId : undefined;
    const records = await orchestrator.listPublishingRecords(
      req.user.workspaceId,
      contentId
    );
    sendSuccess(res, 200, "Publishing records retrieved", { records });
  } catch (error) {
    next(error);
  }
};
