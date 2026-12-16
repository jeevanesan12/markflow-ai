import { NextFunction, Request, Response } from "express";
import * as contentService from "../services/content.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const listContent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const campaignId =
      typeof req.query.campaignId === "string"
        ? req.query.campaignId
        : undefined;
    const platform =
      typeof req.query.platform === "string" ? req.query.platform : undefined;
    const status =
      typeof req.query.status === "string" ? req.query.status : undefined;

    const items = await contentService.listContentByWorkspace(
      req.user.workspaceId,
      { campaignId, platform, status }
    );
    sendSuccess(res, 200, "Content items retrieved successfully", {
      content: items
    });
  } catch (error) {
    next(error);
  }
};

export const getContent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const item = await contentService.getContentById(
      req.params.id,
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Content item retrieved successfully", {
      content: item
    });
  } catch (error) {
    next(error);
  }
};

export const createContent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const payload = {
      ...req.body,
      campaignId: req.body.campaignId || undefined
    };
    const item = await contentService.createContent(
      req.user.workspaceId,
      req.user.userId,
      payload
    );
    sendSuccess(res, 201, "Content item saved successfully", {
      content: item
    });
  } catch (error) {
    next(error);
  }
};

export const updateContent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const payload = {
      ...req.body,
      campaignId:
        req.body.campaignId === "" ? undefined : req.body.campaignId
    };
    const item = await contentService.updateContent(
      req.params.id,
      req.user.workspaceId,
      req.user.userId,
      payload
    );
    sendSuccess(res, 200, "Content item updated successfully", {
      content: item
    });
  } catch (error) {
    next(error);
  }
};

export const deleteContent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    await contentService.deleteContent(req.params.id, req.user.workspaceId);
    sendSuccess(res, 200, "Content item deleted successfully", {
      deletedId: req.params.id
    });
  } catch (error) {
    next(error);
  }
};
