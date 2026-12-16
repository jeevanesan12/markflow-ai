import { NextFunction, Request, Response } from "express";
import { UserRole } from "../types/auth.types";
import { AppError } from "../utils/appError";

export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: ${allowedRoles.join(" or ")}`,
          403
        )
      );
    }

    next();
  };
};
