import { NextFunction, Request, Response } from "express";
import * as approvalService from "../services/approval.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const submit = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await approvalService.submitForApproval({
      workspaceId: req.user.workspaceId,
      contentId: req.params.contentId,
      userId: req.user.userId,
      note: req.body?.note
    });
    sendSuccess(res, 201, "Content submitted for approval", result);
  } catch (error) {
    next(error);
  }
};

export const getPending = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const approvals = await approvalService.listPendingApprovals(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Pending approvals retrieved", { approvals });
  } catch (error) {
    next(error);
  }
};

export const getHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const contentId =
      typeof req.query.contentId === "string" ? req.query.contentId : undefined;
    const result = await approvalService.listApprovalHistory(
      req.user.workspaceId,
      contentId
    );
    sendSuccess(res, 200, "Approval history retrieved", result);
  } catch (error) {
    next(error);
  }
};

export const getById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await approvalService.getApprovalDetails(
      req.params.approvalId,
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Approval details retrieved", result);
  } catch (error) {
    next(error);
  }
};

export const approve = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await approvalService.approveContent({
      approvalId: req.params.approvalId,
      workspaceId: req.user.workspaceId,
      reviewerId: req.user.userId,
      feedback: req.body?.feedback
    });
    sendSuccess(res, 200, "Content approved", result);
  } catch (error) {
    next(error);
  }
};

export const reject = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await approvalService.rejectContent({
      approvalId: req.params.approvalId,
      workspaceId: req.user.workspaceId,
      reviewerId: req.user.userId,
      feedback: req.body.feedback
    });
    sendSuccess(res, 200, "Content rejected", result);
  } catch (error) {
    next(error);
  }
};

export const requestRevision = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await approvalService.requestRevision({
      approvalId: req.params.approvalId,
      workspaceId: req.user.workspaceId,
      reviewerId: req.user.userId,
      feedback: req.body.feedback
    });
    sendSuccess(res, 200, "Revisions requested", result);
  } catch (error) {
    next(error);
  }
};

export const resubmit = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await approvalService.resubmitApproval({
      approvalId: req.params.approvalId,
      workspaceId: req.user.workspaceId,
      userId: req.user.userId,
      note: req.body?.note
    });
    sendSuccess(res, 201, "Revised content resubmitted for approval", result);
  } catch (error) {
    next(error);
  }
};
