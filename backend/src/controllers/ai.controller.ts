import { NextFunction, Request, Response } from "express";
import * as aiUsageService from "../services/ai/ai-usage.service";
import * as aiService from "../services/ai/ai.service";
import * as campaignService from "../services/campaign.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const generateCampaign = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    const { saveCampaign, ...input } = req.body;
    const generated = await aiService.generateCampaignBrief(
      req.user.workspaceId,
      input,
      req.user.userId
    );

    let savedCampaign = null;
    if (saveCampaign !== false) {
      savedCampaign = await campaignService.createCampaign(
        req.user.workspaceId,
        req.user.userId,
        {
          brandProfileId: input.brandProfileId,
          title: input.campaignName,
          objective: input.objective,
          productOrService: input.productOrService,
          targetAudience: input.targetAudience,
          description: input.description,
          mainMessage: input.mainMessage,
          preferredPlatforms: input.preferredPlatforms,
          tone: input.tone,
          callToAction: input.callToAction,
          keywords: input.keywords,
          concept: generated.campaign.concept,
          headline: generated.campaign.headline,
          mainMarketingMessage: generated.campaign.mainMarketingMessage,
          audienceInsights: generated.campaign.audienceInsights,
          contentAngles: generated.campaign.contentAngles,
          ctaSuggestions: generated.campaign.ctaSuggestions,
          generatedKeywords: generated.campaign.keywords,
          aiProvider: generated.ai.provider,
          aiModel: generated.ai.model,
          status: "DRAFT"
        }
      );
    }

    sendSuccess(res, 200, "Campaign strategy generated successfully", {
      generated: generated.campaign,
      campaign: savedCampaign,
      brand: generated.brand,
      ai: generated.ai
    });
  } catch (error) {
    next(error);
  }
};

export const generateSocial = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const result = await aiService.generateSocialContent(
      req.user.workspaceId,
      req.body,
      req.user.userId
    );
    sendSuccess(res, 200, "Social media content generated successfully", result);
  } catch (error) {
    next(error);
  }
};

export const generateBlog = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const result = await aiService.generateBlogArticle(
      req.user.workspaceId,
      req.body,
      req.user.userId
    );
    sendSuccess(res, 200, "Blog article generated successfully", result);
  } catch (error) {
    next(error);
  }
};

export const repurposeContent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const result = await aiService.repurposeCampaignContent(
      req.user.workspaceId,
      req.body,
      req.user.userId
    );
    sendSuccess(res, 200, "Campaign content repurposed successfully", result);
  } catch (error) {
    next(error);
  }
};

export const generateHashtags = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const result = await aiService.suggestHashtags(
      req.user.workspaceId,
      req.body,
      req.user.userId
    );
    sendSuccess(res, 200, "Hashtag suggestions generated successfully", result);
  } catch (error) {
    next(error);
  }
};

export const analyzeSeo = async (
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
      brandProfileId: req.body.brandProfileId || undefined
    };
    const result = await aiService.analyzeSeo(
      req.user.workspaceId,
      payload,
      req.user.userId
    );
    sendSuccess(res, 200, "SEO analysis completed", result);
  } catch (error) {
    next(error);
  }
};

export const analyzeReadability = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const readability = aiService.analyzeReadability(req.body.text);
    sendSuccess(res, 200, "Readability metrics calculated", { readability });
  } catch (error) {
    next(error);
  }
};

export const localizeContent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const result = await aiService.localizeContent(
      req.user.workspaceId,
      req.body,
      req.user.userId
    );
    sendSuccess(res, 200, "Content localized successfully", result);
  } catch (error) {
    next(error);
  }
};

export const suggestCommentReply = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const result = await aiService.generateCommentReplySuggestion(
      req.user.workspaceId,
      req.body,
      req.user.userId
    );
    sendSuccess(
      res,
      200,
      "Reply suggestion generated for manual review",
      result
    );
  } catch (error) {
    next(error);
  }
};

export const getAiUsage = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const startDate =
      typeof req.query.startDate === "string" && req.query.startDate
        ? req.query.startDate
        : undefined;
    const endDate =
      typeof req.query.endDate === "string" && req.query.endDate
        ? req.query.endDate
        : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 25;

    const data = await aiUsageService.getAiUsageSummary({
      workspaceId: req.user.workspaceId,
      startDate,
      endDate,
      page,
      limit
    });
    sendSuccess(res, 200, "AI usage summary retrieved", data);
  } catch (error) {
    next(error);
  }
};
