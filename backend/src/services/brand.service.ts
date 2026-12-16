import { BrandProfile } from "../models";
import { AppError } from "../utils/appError";

export interface BrandProfileInput {
  brandName: string;
  industry: string;
  brandDescription: string;
  targetAudience: string;
  brandPersonality: string[];
  communicationTone: string;
  preferredWritingStyle: string;
  productsAndServices: string[];
  preferredHashtags: string[];
  prohibitedHashtags: string[];
  wordsToAvoid: string[];
  brandWebsite?: string;
}

export const listBrandsByWorkspace = async (workspaceId: string) => {
  return BrandProfile.find({ workspaceId }).sort({ updatedAt: -1 });
};

export const getBrandById = async (brandId: string, workspaceId: string) => {
  const brand = await BrandProfile.findOne({ _id: brandId, workspaceId });
  if (!brand) {
    throw new AppError("Brand profile not found in this workspace", 404);
  }
  return brand;
};

export const createBrand = async (
  workspaceId: string,
  userId: string,
  payload: BrandProfileInput
) => {
  return BrandProfile.create({
    ...payload,
    workspaceId,
    createdBy: userId
  });
};

export const updateBrand = async (
  brandId: string,
  workspaceId: string,
  payload: Partial<BrandProfileInput>
) => {
  const brand = await BrandProfile.findOneAndUpdate(
    { _id: brandId, workspaceId },
    { $set: payload },
    { new: true, runValidators: true }
  );

  if (!brand) {
    throw new AppError("Brand profile not found in this workspace", 404);
  }

  return brand;
};

export const deleteBrand = async (brandId: string, workspaceId: string) => {
  const brand = await BrandProfile.findOneAndDelete({
    _id: brandId,
    workspaceId
  });

  if (!brand) {
    throw new AppError("Brand profile not found in this workspace", 404);
  }

  return brand;
};
