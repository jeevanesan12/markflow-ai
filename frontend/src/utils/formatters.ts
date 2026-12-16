import { UserRole } from "../types";

export const formatRoleLabel = (role: UserRole): string => {
  switch (role) {
    case "ADMIN":
      return "Admin";
    case "MARKETING_MANAGER":
      return "Marketing Manager";
    case "CONTENT_CREATOR":
      return "Content Creator";
    default:
      return role;
  }
};

export const formatShortDate = (isoDate?: string): string => {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
};

export const extractApiErrorMessage = (
  error: unknown,
  fallback = "An unexpected error occurred"
): string => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
            errors?: Array<{ field: string; message: string }>;
          };
        };
      }
    ).response;
    const data = response?.data;
    if (data?.errors && data.errors.length > 0) {
      return data.errors.map((e) => e.message).join(" • ");
    }
    if (data?.message) {
      return data.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
};
