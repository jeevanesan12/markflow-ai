import { z } from "zod";

export const wordPressCredentialsSchema = {
  body: z.object({
    siteUrl: z
      .string({ required_error: "WordPress site URL is required" })
      .trim()
      .min(8, "Please provide a valid WordPress site URL"),
    username: z
      .string({ required_error: "WordPress username is required" })
      .trim()
      .min(1, "Username is required")
      .max(120),
    applicationPassword: z
      .string({ required_error: "Application Password is required" })
      .trim()
      .min(4, "Application Password is required")
      .max(200)
  })
};

export const providerParamSchema = {
  params: z.object({
    provider: z.enum(["LINKEDIN", "WORDPRESS"])
  })
};
