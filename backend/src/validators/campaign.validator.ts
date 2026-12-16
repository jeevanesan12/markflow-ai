import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const campaignIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid campaign ID format")
  })
};

export const createCampaignSchema = {
  body: z.object({
    brandProfileId: z.string().regex(objectIdRegex, "Invalid brandProfileId"),
    title: z.string().trim().min(2).max(140),
    objective: z.string().trim().min(2).max(100),
    productOrService: z.string().trim().max(200).optional(),
    targetAudience: z.string().trim().max(500).optional(),
    description: z.string().trim().max(2000).optional(),
    mainMessage: z.string().trim().max(1000).optional(),
    preferredPlatforms: z.array(z.string().trim()).optional(),
    tone: z.string().trim().max(120).optional(),
    callToAction: z.string().trim().max(200).optional(),
    keywords: z.array(z.string().trim()).optional(),
    concept: z.string().trim().optional(),
    headline: z.string().trim().optional(),
    mainMarketingMessage: z.string().trim().optional(),
    audienceInsights: z.string().trim().optional(),
    contentAngles: z.array(z.string().trim()).optional(),
    ctaSuggestions: z.array(z.string().trim()).optional(),
    generatedKeywords: z.array(z.string().trim()).optional(),
    aiProvider: z.enum(["groq", "fallback", "manual"]).optional(),
    aiModel: z.string().trim().optional(),
    status: z.enum(["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"]).optional()
  })
};

export const updateCampaignSchema = {
  params: campaignIdParamSchema.params,
  body: createCampaignSchema.body
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update"
    })
};
