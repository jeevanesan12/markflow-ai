import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const submitApprovalSchema = {
  params: z.object({
    contentId: z.string().regex(objectIdRegex, "Invalid contentId format")
  }),
  body: z
    .object({
      note: z.string().trim().max(500).optional()
    })
    .optional()
};

export const approvalIdParamSchema = {
  params: z.object({
    approvalId: z.string().regex(objectIdRegex, "Invalid approvalId format")
  })
};

export const approveActionSchema = {
  params: approvalIdParamSchema.params,
  body: z
    .object({
      feedback: z.string().trim().max(1000).optional()
    })
    .optional()
};

export const rejectActionSchema = {
  params: approvalIdParamSchema.params,
  body: z.object({
    feedback: z
      .string({ required_error: "Rejection feedback is required" })
      .trim()
      .min(3, "Please provide at least 3 characters of rejection feedback")
      .max(1000)
  })
};

export const requestRevisionSchema = {
  params: approvalIdParamSchema.params,
  body: z.object({
    feedback: z
      .string({ required_error: "Revision feedback is required" })
      .trim()
      .min(3, "Please provide at least 3 characters of revision feedback")
      .max(1000)
  })
};

export const resubmitSchema = {
  params: approvalIdParamSchema.params,
  body: z
    .object({
      note: z.string().trim().max(500).optional()
    })
    .optional()
};
