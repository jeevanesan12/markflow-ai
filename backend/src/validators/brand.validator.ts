import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const stringArrayField = z.array(z.string().trim().min(1)).default([]);

const optionalUrlField = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Brand website must be a valid http(s) URL" }
  );

export const brandIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid brand profile ID format")
  })
};

export const createBrandSchema = {
  body: z.object({
    brandName: z
      .string({ required_error: "Brand name is required" })
      .trim()
      .min(2, "Brand name must be at least 2 characters")
      .max(100, "Brand name must not exceed 100 characters"),
    industry: z
      .string({ required_error: "Industry is required" })
      .trim()
      .min(2, "Industry must be at least 2 characters")
      .max(100, "Industry must not exceed 100 characters"),
    brandDescription: z
      .string({ required_error: "Brand description is required" })
      .trim()
      .min(10, "Brand description must be at least 10 characters")
      .max(2000, "Brand description must not exceed 2000 characters"),
    targetAudience: z
      .string({ required_error: "Target audience is required" })
      .trim()
      .min(3, "Target audience must be at least 3 characters")
      .max(1000, "Target audience must not exceed 1000 characters"),
    brandPersonality: stringArrayField,
    communicationTone: z
      .string({ required_error: "Communication tone is required" })
      .trim()
      .min(2, "Communication tone must be at least 2 characters")
      .max(200, "Communication tone must not exceed 200 characters"),
    preferredWritingStyle: z
      .string({ required_error: "Preferred writing style is required" })
      .trim()
      .min(2, "Preferred writing style must be at least 2 characters")
      .max(200, "Preferred writing style must not exceed 200 characters"),
    productsAndServices: stringArrayField,
    preferredHashtags: stringArrayField,
    prohibitedHashtags: stringArrayField,
    wordsToAvoid: stringArrayField,
    brandWebsite: optionalUrlField
  })
};

export const updateBrandSchema = {
  params: brandIdParamSchema.params,
  body: createBrandSchema.body.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" }
  )
};
