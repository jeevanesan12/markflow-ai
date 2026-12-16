import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const weeklyReportGenerateSchema = {
  body: z
    .object({
      periodStart: z.string().trim().optional(),
      periodEnd: z.string().trim().optional()
    })
    .optional()
};

export const reportIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid report ID format")
  })
};
