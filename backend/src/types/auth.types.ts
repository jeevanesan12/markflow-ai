export const USER_ROLES = {
  ADMIN: "ADMIN",
  MARKETING_MANAGER: "MARKETING_MANAGER",
  CONTENT_CREATOR: "CONTENT_CREATOR"
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  workspaceId: string;
}
