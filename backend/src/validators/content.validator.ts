import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const contentIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid content ID format")
  })
};

const contentBodyFields = z.object({
  brandProfileId: z.string().regex(objectIdRegex, "Invalid brandProfileId"),
  campaignId: z
    .string()
    .regex(objectIdRegex, "Invalid campaignId")
    .optional()
    .or(z.literal("")),
  platform: z.enum([
    "LINKEDIN",
    "INSTAGRAM",
    "FACEBOOK",
    "TWITTER",
    "BLOG",
    "PROMO"
  ]),
  contentType: z.string().trim().max(80).optional(),
  title: z.string().trim().max(240).optional(),
  body: z.string().trim().min(1, "Content body is required").max(30000),
  seoTitle: z.string().trim().max(240).optional(),
  metaDescription: z.string().trim().max(500).optional(),
  introduction: z.string().trim().max(5000).optional(),
  headings: z
    .array(
      z.object({
        level: z.enum(["H2", "H3"]),
        text: z.string().trim().min(1)
      })
    )
    .optional(),
  conclusion: z.string().trim().max(5000).optional(),
  cta: z.string().trim().max(400).optional(),
  keywords: z.array(z.string().trim()).optional(),
  tags: z.array(z.string().trim()).optional(),
  hashtags: z.array(z.string().trim()).optional(),
  language: z.enum(["English", "Tamil", "Hindi"]).optional(),
  imageUrl: z.string().trim().url("Invalid image URL").optional().or(z.literal("")),
  aiProvider: z.enum(["groq", "fallback", "manual"]).optional(),
  aiModel: z.string().trim().optional()
});

export const createContentSchema = {
  body: contentBodyFields.extend({
    // Optional status accepted only if DRAFT; non-DRAFT values are rejected to prevent workflow bypass
    status: z.enum(["DRAFT"]).optional()
  })
};

export const updateContentSchema = {
  params: contentIdParamSchema.params,
  body: contentBodyFields
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one editable field must be provided for update"
    })
};
