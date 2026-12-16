import {
  ApiSuccessResponse,
  CalendarResponseData,
  ContentItem,
  ContentWorkflowDetails,
  PublishTargetProvider,
  ScheduledPostItem
} from "../types";
import { apiClient } from "./api";

export const scheduleContentRequest = async (payload: {
  contentId: string;
  scheduledAt: string;
  timezone: string;
  targetProvider?: PublishTargetProvider;
}): Promise<{ scheduledPost: ScheduledPostItem; content: ContentItem }> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ scheduledPost: ScheduledPostItem; content: ContentItem }>
  >("/schedule", payload);
  return response.data.data;
};

export const listSchedulesRequest = async (params?: {
  platform?: string;
  campaignId?: string;
  status?: string;
}): Promise<ScheduledPostItem[]> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ scheduledPosts: ScheduledPostItem[] }>
  >("/schedule", { params });
  return response.data.data.scheduledPosts;
};

export const reschedulePostRequest = async (
  scheduledPostId: string,
  payload: { scheduledAt: string; timezone?: string }
): Promise<{ scheduledPost: ScheduledPostItem; content: ContentItem }> => {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ scheduledPost: ScheduledPostItem; content: ContentItem }>
  >(`/schedule/${scheduledPostId}/reschedule`, payload);
  return response.data.data;
};

export const cancelScheduledPostRequest = async (
  scheduledPostId: string,
  reason?: string
): Promise<{ scheduledPost: ScheduledPostItem; content: ContentItem }> => {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ scheduledPost: ScheduledPostItem; content: ContentItem }>
  >(`/schedule/${scheduledPostId}/cancel`, { reason });
  return response.data.data;
};

export const processDueSchedulesRequest = async (): Promise<{
  skipped: boolean;
  summary?: { processed: number; published: number; retried: number; failed: number };
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      skipped: boolean;
      summary?: { processed: number; published: number; retried: number; failed: number };
    }>
  >("/schedule/process-due");
  return response.data.data;
};

export const getCalendarDataRequest = async (params?: {
  platform?: string;
  campaignId?: string;
  status?: string;
  timezone?: string;
}): Promise<CalendarResponseData> => {
  const response = await apiClient.get<
    ApiSuccessResponse<CalendarResponseData>
  >("/calendar", { params });
  return response.data.data;
};

export const getContentWorkflowRequest = async (
  contentId: string
): Promise<ContentWorkflowDetails> => {
  const response = await apiClient.get<
    ApiSuccessResponse<ContentWorkflowDetails>
  >(`/content/${contentId}/workflow`);
  return response.data.data;
};
