import {
  ApiSuccessResponse,
  ContentItem,
  ContentPayload
} from "../types";
import { apiClient } from "./api";

export const listContentRequest = async (params?: {
  campaignId?: string;
  platform?: string;
}): Promise<ContentItem[]> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ content: ContentItem[] }>
  >("/content", { params });
  return response.data.data.content;
};

export const getContentRequest = async (id: string): Promise<ContentItem> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ content: ContentItem }>
  >(`/content/${id}`);
  return response.data.data.content;
};

export const createContentRequest = async (
  payload: ContentPayload
): Promise<ContentItem> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ content: ContentItem }>
  >("/content", payload);
  return response.data.data.content;
};

export const updateContentRequest = async (
  id: string,
  payload: Partial<ContentPayload>
): Promise<ContentItem> => {
  const response = await apiClient.put<
    ApiSuccessResponse<{ content: ContentItem }>
  >(`/content/${id}`, payload);
  return response.data.data.content;
};

export const deleteContentRequest = async (id: string): Promise<void> => {
  await apiClient.delete(`/content/${id}`);
};
