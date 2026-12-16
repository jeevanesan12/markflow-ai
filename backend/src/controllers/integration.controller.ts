import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { IntegrationProvider } from "../models";
import * as integrationService from "../services/integrations/integration.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const listIntegrations = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const integrations = await integrationService.listWorkspaceIntegrations(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Workspace integrations retrieved", { integrations });
  } catch (error) {
    next(error);
  }
};

export const startLinkedInOAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const { authorizationUrl } = integrationService.initiateLinkedInConnect(
      req.user.workspaceId,
      req.user.userId
    );
    sendSuccess(res, 200, "LinkedIn authorization URL generated", {
      authorizationUrl
    });
  } catch (error) {
    next(error);
  }
};

export const linkedInOAuthCallback = async (
  req: Request,
  res: Response
): Promise<void> => {
  const settingsBase = `${env.frontendUrl}/settings`;
  try {
    const code =
      typeof req.query.code === "string" ? req.query.code : undefined;
    const state =
      typeof req.query.state === "string" ? req.query.state : undefined;
    const error =
      typeof req.query.error === "string" ? req.query.error : undefined;
    const errorDescription =
      typeof req.query.error_description === "string"
        ? req.query.error_description
        : undefined;

    const result = await integrationService.completeLinkedInCallback({
      code,
      state,
      error,
      errorDescription
    });

    if (!result.success) {
      res.redirect(
        `${settingsBase}?linkedin_error=${encodeURIComponent(
          result.errorMessage || "LinkedIn authorization cancelled"
        )}`
      );
      return;
    }

    res.redirect(`${settingsBase}?linkedin=connected`);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "LinkedIn connection failed";
    res.redirect(
      `${settingsBase}?linkedin_error=${encodeURIComponent(message)}`
    );
  }
};

export const testLinkedIn = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await integrationService.testLinkedInIntegration(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "LinkedIn connection check completed", result);
  } catch (error) {
    next(error);
  }
};

export const testWordPress = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const siteInfo = await integrationService.testWordPressInput(req.body);
    sendSuccess(res, 200, "WordPress credentials verified successfully", {
      siteInfo
    });
  } catch (error) {
    next(error);
  }
};

export const connectWordPress = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await integrationService.connectWordPressIntegration(
      req.user.workspaceId,
      req.user.userId,
      req.body
    );
    sendSuccess(res, 200, "WordPress integration connected", result);
  } catch (error) {
    next(error);
  }
};

export const testSavedWordPress = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const result = await integrationService.testSavedWordPressIntegration(
      req.user.workspaceId
    );
    sendSuccess(res, 200, "WordPress saved connection check completed", result);
  } catch (error) {
    next(error);
  }
};

export const disconnectIntegration = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) return next(new AppError("Authentication required", 401));
    const provider = req.params.provider as IntegrationProvider;
    const integration = await integrationService.disconnectWorkspaceIntegration(
      req.user.workspaceId,
      provider
    );
    sendSuccess(res, 200, `${provider} integration disconnected`, {
      integration
    });
  } catch (error) {
    next(error);
  }
};
