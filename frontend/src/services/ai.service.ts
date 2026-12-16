import {
  AiBlogGeneratePayload,
  AiBlogResponseData,
  AiCampaignGeneratePayload,
  AiCampaignResponseData,
  AiHashtagPayload,
  AiHashtagResponseData,
  AiLocalizePayload,
  AiLocalizeResponseData,
  AiReadabilityResult,
  AiRepurposePayload,
  AiRepurposeResponseData,
  AiSeoAnalyzePayload,
  AiSeoResponseData,
  AiSocialGeneratePayload,
  AiSocialResponseData,
  ApiSuccessResponse
} from "../types";
import { apiClient } from "./api";

export const generateAiCampaignRequest = async (
  payload: AiCampaignGeneratePayload
): Promise<AiCampaignResponseData> => {
  const response = await apiClient.post<
    ApiSuccessResponse<AiCampaignResponseData>
  >("/ai/campaign/generate", payload, { timeout: 30000 });
  return response.data.data;
};

export const generateAiSocialRequest = async (
  payload: AiSocialGeneratePayload
): Promise<AiSocialResponseData> => {
  const response = await apiClient.post<
    ApiSuccessResponse<AiSocialResponseData>
  >("/ai/social/generate", payload, { timeout: 30000 });
  return response.data.data;
};

export const generateAiBlogRequest = async (
  payload: AiBlogGeneratePayload
): Promise<AiBlogResponseData> => {
  const response = await apiClient.post<
    ApiSuccessResponse<AiBlogResponseData>
  >("/ai/blog/generate", payload, { timeout: 30000 });
  return response.data.data;
};

export const repurposeContentRequest = async (
  payload: AiRepurposePayload
): Promise<AiRepurposeResponseData> => {
  const response = await apiClient.post<
    ApiSuccessResponse<AiRepurposeResponseData>
  >("/ai/repurpose", payload, { timeout: 30000 });
  return response.data.data;
};

export const suggestHashtagsRequest = async (
  payload: AiHashtagPayload
): Promise<AiHashtagResponseData> => {
  const response = await apiClient.post<
    ApiSuccessResponse<AiHashtagResponseData>
  >("/ai/hashtags", payload, { timeout: 30000 });
  return response.data.data;
};

export const analyzeSeoRequest = async (
  payload: AiSeoAnalyzePayload
): Promise<AiSeoResponseData> => {
  const response = await apiClient.post<
    ApiSuccessResponse<AiSeoResponseData>
  >("/ai/seo/analyze", payload, { timeout: 30000 });
  return response.data.data;
};

export const analyzeReadabilityRequest = async (
  text: string
): Promise<AiReadabilityResult> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ readability: AiReadabilityResult }>
  >("/ai/readability/analyze", { text });
  return response.data.data.readability;
};

export const localizeContentRequest = async (
  payload: AiLocalizePayload
): Promise<AiLocalizeResponseData> => {
  const response = await apiClient.post<
    ApiSuccessResponse<AiLocalizeResponseData>
  >("/ai/localize", payload, { timeout: 30000 });
  return response.data.data;
};
