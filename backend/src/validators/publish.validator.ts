import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const publishNowSchema = {
  body: z.object({
    contentId: z
      .string({ required_error: "contentId is required" })
      .regex(objectIdRegex, "Invalid contentId format"),
    targetProvider: z.enum(["LINKEDIN", "WORDPRESS", "MOCK"]),
    publishAsDraft: z.boolean().optional().default(false)
  })
};
