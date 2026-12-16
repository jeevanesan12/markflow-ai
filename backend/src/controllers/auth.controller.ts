import { NextFunction, Request, Response } from "express";
import * as authService from "../services/auth.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await authService.registerUser(req.body);
    sendSuccess(res, 201, "Account registered successfully", result);
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await authService.loginUser(req.body);
    sendSuccess(res, 200, "Authentication successful", result);
  } catch (error) {
    next(error);
  }
};

export const logout = (
  _req: Request,
  res: Response
): Response => {
  return sendSuccess(
    res,
    200,
    "Logged out successfully. Discard the client access token.",
    { loggedOut: true }
  );
};

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const profile = await authService.getCurrentUserProfile(req.user.userId);
    sendSuccess(res, 200, "Current user profile retrieved", profile);
  } catch (error) {
    next(error);
  }
};

export const adminCheck = (req: Request, res: Response): Response => {
  return sendSuccess(res, 200, "Admin role authorization verified", {
    authorized: true,
    role: req.user?.role,
    workspaceId: req.user?.workspaceId
  });
};
