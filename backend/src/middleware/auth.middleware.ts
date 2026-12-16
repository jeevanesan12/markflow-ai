import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { User } from "../models";
import { UserRole } from "../types/auth.types";
import { AppError } from "../utils/appError";

interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  workspaceId: string;
}

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new AppError("Authentication token is required", 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError("Authentication token is required", 401));
    }

    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    const user = await User.findById(decoded.userId).lean();

    if (!user || !user.isActive) {
      return next(new AppError("User account is inactive or no longer exists", 401));
    }

    req.user = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      workspaceId: user.workspaceId.toString()
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return next(new AppError("Invalid or expired authentication token", 401));
    }
    next(error);
  }
};
