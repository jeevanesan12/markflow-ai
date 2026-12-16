import { z } from "zod";
import { USER_ROLES } from "../types/auth.types";

export const registerSchema = {
  body: z.object({
    firstName: z
      .string({ required_error: "First name is required" })
      .trim()
      .min(2, "First name must be at least 2 characters")
      .max(50, "First name must not exceed 50 characters"),
    lastName: z
      .string({ required_error: "Last name is required" })
      .trim()
      .min(2, "Last name must be at least 2 characters")
      .max(50, "Last name must not exceed 50 characters"),
    email: z
      .string({ required_error: "Email is required" })
      .trim()
      .email("Please provide a valid email address")
      .toLowerCase(),
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must not exceed 128 characters"),
    workspaceName: z
      .string({ required_error: "Workspace name is required" })
      .trim()
      .min(2, "Workspace name must be at least 2 characters")
      .max(80, "Workspace name must not exceed 80 characters"),
    role: z
      .enum([
        USER_ROLES.ADMIN,
        USER_ROLES.MARKETING_MANAGER,
        USER_ROLES.CONTENT_CREATOR
      ])
      .optional()
  })
};

export const loginSchema = {
  body: z.object({
    email: z
      .string({ required_error: "Email is required" })
      .trim()
      .email("Please provide a valid email address")
      .toLowerCase(),
    password: z
      .string({ required_error: "Password is required" })
      .min(1, "Password is required")
  })
};
