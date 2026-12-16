import { NextFunction, Request, Response } from "express";
import * as brandService from "../services/brand.service";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/appError";

export const listBrands = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const brands = await brandService.listBrandsByWorkspace(req.user.workspaceId);
    sendSuccess(res, 200, "Brand profiles retrieved successfully", { brands });
  } catch (error) {
    next(error);
  }
};

export const getBrand = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const brand = await brandService.getBrandById(
      req.params.id,
      req.user.workspaceId
    );
    sendSuccess(res, 200, "Brand profile retrieved successfully", { brand });
  } catch (error) {
    next(error);
  }
};

export const createBrand = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const brand = await brandService.createBrand(
      req.user.workspaceId,
      req.user.userId,
      req.body
    );
    sendSuccess(res, 201, "Brand profile created successfully", { brand });
  } catch (error) {
    next(error);
  }
};

export const updateBrand = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    const brand = await brandService.updateBrand(
      req.params.id,
      req.user.workspaceId,
      req.body
    );
    sendSuccess(res, 200, "Brand profile updated successfully", { brand });
  } catch (error) {
    next(error);
  }
};

export const deleteBrand = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    await brandService.deleteBrand(req.params.id, req.user.workspaceId);
    sendSuccess(res, 200, "Brand profile deleted successfully", {
      deletedId: req.params.id
    });
  } catch (error) {
    next(error);
  }
};
