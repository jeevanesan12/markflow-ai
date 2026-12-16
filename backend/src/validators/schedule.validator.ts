import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const scheduleIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid scheduled post ID format")
  })
};

export const createScheduleSchema = {
  body: z.object({
    contentId: z
      .string({ required_error: "contentId is required" })
      .regex(objectIdRegex, "Invalid contentId format"),
    scheduledAt: z
      .string({ required_error: "scheduledAt is required" })
      .trim()
      .min(4, "scheduledAt is required"),
    timezone: z.string().trim().min(1).max(80).default("UTC"),
    targetProvider: z.enum(["LINKEDIN", "WORDPRESS", "MOCK"]).optional().default("MOCK"),
    maxAttempts: z.coerce.number().int().min(1).max(5).optional().default(3)
  })
};

export const rescheduleSchema = {
  params: scheduleIdParamSchema.params,
  body: z.object({
    scheduledAt: z
      .string({ required_error: "scheduledAt is required" })
      .trim()
      .min(4),
    timezone: z.string().trim().min(1).max(80).optional()
  })
};

export const cancelScheduleSchema = {
  params: scheduleIdParamSchema.params,
  body: z
    .object({
      reason: z.string().trim().max(400).optional()
    })
    .optional()
};
