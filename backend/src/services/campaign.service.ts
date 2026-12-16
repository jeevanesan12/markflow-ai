import { BrandProfile, Campaign } from "../models";
import { AppError } from "../utils/appError";

export interface CampaignInput {
  brandProfileId: string;
  title: string;
  objective: string;
  productOrService?: string;
  targetAudience?: string;
  description?: string;
  mainMessage?: string;
  preferredPlatforms?: string[];
  tone?: string;
  callToAction?: string;
  keywords?: string[];
  concept?: string;
  headline?: string;
  mainMarketingMessage?: string;
  audienceInsights?: string;
  contentAngles?: string[];
  ctaSuggestions?: string[];
  generatedKeywords?: string[];
  aiProvider?: "groq" | "fallback" | "manual";
  aiModel?: string;
  status?: "DRAFT" | "ACTIVE" | "COMPLETED" | "ARCHIVED";
}

const verifyWorkspaceBrand = async (
  brandProfileId: string,
  workspaceId: string
) => {
  const brand = await BrandProfile.findOne({ _id: brandProfileId, workspaceId });
  if (!brand) {
    throw new AppError("Brand profile not found in this workspace", 404);
  }
  return brand;
};

export const listCampaignsByWorkspace = async (workspaceId: string) => {
  return Campaign.find({ workspaceId })
    .populate("brandProfileId", "brandName industry")
    .sort({ updatedAt: -1 });
};

export const getCampaignById = async (
  campaignId: string,
  workspaceId: string
) => {
  const campaign = await Campaign.findOne({
    _id: campaignId,
    workspaceId
  }).populate("brandProfileId", "brandName industry");

  if (!campaign) {
    throw new AppError("Campaign not found in this workspace", 404);
  }
  return campaign;
};

export const createCampaign = async (
  workspaceId: string,
  userId: string,
  payload: CampaignInput
) => {
  await verifyWorkspaceBrand(payload.brandProfileId, workspaceId);

  return Campaign.create({
    ...payload,
    workspaceId,
    createdBy: userId
  });
};

export const updateCampaign = async (
  campaignId: string,
  workspaceId: string,
  payload: Partial<CampaignInput>
) => {
  if (payload.brandProfileId) {
    await verifyWorkspaceBrand(payload.brandProfileId, workspaceId);
  }

  const campaign = await Campaign.findOneAndUpdate(
    { _id: campaignId, workspaceId },
    { $set: payload },
    { new: true, runValidators: true }
  );

  if (!campaign) {
    throw new AppError("Campaign not found in this workspace", 404);
  }

  return campaign;
};

export const deleteCampaign = async (
  campaignId: string,
  workspaceId: string
) => {
  const campaign = await Campaign.findOneAndDelete({
    _id: campaignId,
    workspaceId
  });

  if (!campaign) {
    throw new AppError("Campaign not found in this workspace", 404);
  }

  return campaign;
};
