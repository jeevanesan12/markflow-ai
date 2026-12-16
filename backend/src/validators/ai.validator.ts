import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const aiCampaignGenerateSchema = {
  body: z.object({
    brandProfileId: z
      .string({ required_error: "Brand profile is required" })
      .regex(objectIdRegex, "Invalid brandProfileId format"),
    campaignName: z
      .string({ required_error: "Campaign name is required" })
      .trim()
      .min(2, "Campaign name must be at least 2 characters")
      .max(140),
    productOrService: z
      .string({ required_error: "Product or service is required" })
      .trim()
      .min(2, "Product or service is required")
      .max(200),
    objective: z
      .string({ required_error: "Campaign objective is required" })
      .trim()
      .min(2)
      .max(100),
    targetAudience: z
      .string({ required_error: "Target audience is required" })
      .trim()
      .min(3)
      .max(500),
    description: z
      .string({ required_error: "Campaign description is required" })
      .trim()
      .min(5, "Campaign description must be at least 5 characters")
      .max(2000),
    mainMessage: z.string().trim().max(1000).optional().default(""),
    preferredPlatforms: z.array(z.string().trim().min(1)).default([]),
    tone: z
      .string({ required_error: "Tone is required" })
      .trim()
      .min(2)
      .max(120),
    callToAction: z
      .string({ required_error: "Call to action is required" })
      .trim()
      .min(2)
      .max(200),
    keywords: z.array(z.string().trim().min(1)).default([]),
    saveCampaign: z.boolean().optional().default(true)
  })
};

export const aiSocialGenerateSchema = {
  body: z.object({
    brandProfileId: z
      .string({ required_error: "Brand profile is required" })
      .regex(objectIdRegex, "Invalid brandProfileId format"),
    campaignId: z
      .string()
      .regex(objectIdRegex, "Invalid campaignId format")
      .optional()
      .or(z.literal("")),
    platform: z.enum(["LINKEDIN", "INSTAGRAM", "FACEBOOK"]),
    brief: z
      .string({ required_error: "Content brief is required" })
      .trim()
      .min(5, "Brief must be at least 5 characters")
      .max(2000),
    contentType: z.string().trim().min(2).max(80).default("Social Post"),
    tone: z.string().trim().max(120).optional()
  })
};

export const aiBlogGenerateSchema = {
  body: z.object({
    brandProfileId: z
      .string({ required_error: "Brand profile is required" })
      .regex(objectIdRegex, "Invalid brandProfileId format"),
    campaignId: z
      .string()
      .regex(objectIdRegex, "Invalid campaignId format")
      .optional()
      .or(z.literal("")),
    topic: z
      .string({ required_error: "Topic is required" })
      .trim()
      .min(3, "Topic must be at least 3 characters")
      .max(240),
    targetAudience: z
      .string({ required_error: "Target audience is required" })
      .trim()
      .min(3)
      .max(400),
    keywords: z.array(z.string().trim().min(1)).default([]),
    articlePurpose: z
      .string({ required_error: "Article purpose is required" })
      .trim()
      .min(2)
      .max(160),
    tone: z
      .string({ required_error: "Tone is required" })
      .trim()
      .min(2)
      .max(120),
    desiredWordCount: z.coerce.number().int().min(200).max(3500).default(700),
    regenerateSection: z
      .enum([
        "all",
        "seoTitle",
        "metaDescription",
        "introduction",
        "headings",
        "body",
        "conclusion",
        "cta"
      ])
      .optional()
      .default("all"),
    existingDraft: z
      .object({
        seoTitle: z.string().optional(),
        metaDescription: z.string().optional(),
        introduction: z.string().optional(),
        body: z.string().optional(),
        conclusion: z.string().optional(),
        cta: z.string().optional()
      })
      .optional()
  })
};

export const aiRepurposeSchema = {
  body: z.object({
    brandProfileId: z
      .string({ required_error: "Brand profile is required" })
      .regex(objectIdRegex, "Invalid brandProfileId format"),
    campaignId: z
      .string()
      .regex(objectIdRegex, "Invalid campaignId format")
      .optional()
      .or(z.literal("")),
    sourceType: z.enum(["brief", "blog"]),
    sourceTitle: z.string().trim().max(200).optional(),
    sourceContent: z
      .string({ required_error: "Source content is required" })
      .trim()
      .min(15, "Source content must be at least 15 characters")
      .max(12000),
    regenerateTarget: z
      .enum([
        "all",
        "linkedin",
        "instagram",
        "facebook",
        "promotional",
        "hashtags",
        "ctas"
      ])
      .optional()
      .default("all")
  })
};

export const aiHashtagsSchema = {
  body: z.object({
    brandProfileId: z
      .string({ required_error: "Brand profile is required" })
      .regex(objectIdRegex, "Invalid brandProfileId format"),
    topic: z
      .string({ required_error: "Topic is required" })
      .trim()
      .min(2, "Topic must be at least 2 characters")
      .max(240),
    platform: z.enum(["LINKEDIN", "INSTAGRAM", "FACEBOOK"]).default("LINKEDIN")
  })
};

export const aiSeoAnalyzeSchema = {
  body: z.object({
    brandProfileId: z
      .string()
      .regex(objectIdRegex, "Invalid brandProfileId format")
      .optional()
      .or(z.literal("")),
    title: z
      .string({ required_error: "SEO title is required" })
      .trim()
      .min(2, "Title is required")
      .max(200),
    metaDescription: z.string().trim().max(500).default(""),
    body: z
      .string({ required_error: "Content body is required" })
      .trim()
      .min(10, "Body must be at least 10 characters")
      .max(20000),
    targetKeywords: z.array(z.string().trim().min(1)).default([])
  })
};

export const aiReadabilityAnalyzeSchema = {
  body: z.object({
    text: z
      .string({ required_error: "Text is required" })
      .trim()
      .min(1, "Text is required for readability analysis")
      .max(30000)
  })
};

export const aiLocalizeSchema = {
  body: z.object({
    brandProfileId: z
      .string({ required_error: "Brand profile is required" })
      .regex(objectIdRegex, "Invalid brandProfileId format"),
    targetLanguage: z.enum(["English", "Tamil", "Hindi"]),
    title: z.string().trim().max(240).optional().default(""),
    content: z
      .string({ required_error: "Content is required" })
      .trim()
      .min(5, "Content must be at least 5 characters")
      .max(10000),
    cta: z.string().trim().max(300).optional().default("")
  })
};

export const aiCommentReplySchema = {
  body: z.object({
    brandProfileId: z
      .string({ required_error: "Brand profile is required" })
      .regex(objectIdRegex, "Invalid brandProfileId format"),
    platform: z
      .enum(["LINKEDIN", "INSTAGRAM", "FACEBOOK", "WORDPRESS"])
      .default("LINKEDIN"),
    commentText: z
      .string({ required_error: "Comment text is required" })
      .trim()
      .min(2, "Comment text must be at least 2 characters")
      .max(2000),
    postContext: z.string().trim().max(1000).optional()
  })
};
