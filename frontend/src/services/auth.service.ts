import {
  ApiSuccessResponse,
  AuthResponseData,
  HealthStatus,
  User,
  UserRole,
  Workspace
} from "../types";
import { apiClient } from "./api";

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  workspaceName: string;
  role?: UserRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const registerRequest = async (
  payload: RegisterPayload
): Promise<AuthResponseData> => {
  const response = await apiClient.post<ApiSuccessResponse<AuthResponseData>>(
    "/auth/register",
    payload
  );
  return response.data.data;
};

export const loginRequest = async (
  payload: LoginPayload
): Promise<AuthResponseData> => {
  const response = await apiClient.post<ApiSuccessResponse<AuthResponseData>>(
    "/auth/login",
    payload
  );
  return response.data.data;
};

export const logoutRequest = async (): Promise<void> => {
  await apiClient.post("/auth/logout");
};

export const getMeRequest = async (): Promise<{
  user: User;
  workspace: Workspace | null;
}> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ user: User; workspace: Workspace | null }>
  >("/auth/me");
  return response.data.data;
};

export const getHealthRequest = async (): Promise<HealthStatus> => {
  const response = await apiClient.get<ApiSuccessResponse<HealthStatus>>(
    "/health"
  );
  return response.data.data;
};
