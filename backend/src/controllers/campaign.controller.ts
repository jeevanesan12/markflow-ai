import { NextFunction, Request, Response } from "express";
import * as campaignService from "../services/campaign.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const listCampaigns = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const campaigns = await campaignService.listCampaignsByWorkspace(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Campaigns retrieved successfully", { campaigns });
  } catch (error) {
    next(error);
  }
};

export const getCampaign = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const campaign = await campaignService.getCampaignById(
      req.params.id,
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Campaign retrieved successfully", { campaign });
  } catch (error) {
    next(error);
  }
};

export const createCampaign = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const campaign = await campaignService.createCampaign(
      req.user.workspaceId,
      req.user.userId,
      req.body
    );
    sendSuccess(res, 201, "Campaign created successfully", { campaign });
  } catch (error) {
    next(error);
  }
};

export const updateCampaign = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const campaign = await campaignService.updateCampaign(
      req.params.id,
      req.user.workspaceId,
      req.body
    );
    sendSuccess(res, 200, "Campaign updated successfully", { campaign });
  } catch (error) {
    next(error);
  }
};

export const deleteCampaign = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    await campaignService.deleteCampaign(req.params.id, req.user.workspaceId);
    sendSuccess(res, 200, "Campaign deleted successfully", {
      deletedId: req.params.id
    });
  } catch (error) {
    next(error);
  }
};
