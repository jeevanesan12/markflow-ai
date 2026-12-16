import {
  AiExecutionMeta,
  AiUsageSummaryData,
  AnalyticsOverviewData,
  ApiSuccessResponse,
  CampaignIntelligenceData,
  WeeklyReportItem
} from "../types";
import { apiClient } from "./api";

export const getAnalyticsOverviewRequest = async (params?: {
  startDate?: string;
  endDate?: string;
  campaignId?: string;
  platform?: string;
  status?: string;
}): Promise<AnalyticsOverviewData> => {
  const response = await apiClient.get<
    ApiSuccessResponse<AnalyticsOverviewData>
  >("/analytics/overview", { params });
  return response.data.data;
};

export const getCampaignIntelligenceRequest =
  async (): Promise<CampaignIntelligenceData> => {
    const response = await apiClient.get<
      ApiSuccessResponse<{ intelligence: CampaignIntelligenceData }>
    >("/analytics/intelligence");
    return response.data.data.intelligence;
  };

export const syncExternalAnalyticsRequest = async (): Promise<{
  results: Array<{
    provider: string;
    status: "SYNCED" | "UNAVAILABLE" | "ERROR";
    message: string;
    snapshotsCreated: number;
  }>;
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      results: Array<{
        provider: string;
        status: "SYNCED" | "UNAVAILABLE" | "ERROR";
        message: string;
        snapshotsCreated: number;
      }>;
    }>
  >("/analytics/sync-external");
  return response.data.data;
};

export const getAiUsageRequest = async (params?: {
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<AiUsageSummaryData> => {
  const response = await apiClient.get<ApiSuccessResponse<AiUsageSummaryData>>(
    "/ai/usage",
    { params }
  );
  return response.data.data;
};

export const generateWeeklyReportRequest = async (payload?: {
  periodStart?: string;
  periodEnd?: string;
}): Promise<{ report: WeeklyReportItem; ai: AiExecutionMeta }> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ report: WeeklyReportItem; ai: AiExecutionMeta }>
  >("/reports/weekly", payload || {});
  return response.data.data;
};

export const listWeeklyReportsRequest = async (): Promise<
  WeeklyReportItem[]
> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ reports: WeeklyReportItem[] }>
  >("/reports/weekly");
  return response.data.data.reports;
};

export const suggestCommentReplyRequest = async (payload: {
  brandProfileId: string;
  platform: "LINKEDIN" | "INSTAGRAM" | "FACEBOOK" | "WORDPRESS";
  commentText: string;
  postContext?: string;
}): Promise<{
  suggestion: {
    suggestedReply: string;
    toneSummary: string;
    requiresManualConfirmation: boolean;
  };
  ai: AiExecutionMeta;
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      suggestion: {
        suggestedReply: string;
        toneSummary: string;
        requiresManualConfirmation: boolean;
      };
      ai: AiExecutionMeta;
    }>
  >("/ai/comment-reply", payload);
  return response.data.data;
};
