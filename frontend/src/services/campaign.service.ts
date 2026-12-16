import {
  ApiSuccessResponse,
  Campaign,
  CampaignPayload
} from "../types";
import { apiClient } from "./api";

export const listCampaignsRequest = async (): Promise<Campaign[]> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ campaigns: Campaign[] }>
  >("/campaigns");
  return response.data.data.campaigns;
};

export const getCampaignRequest = async (id: string): Promise<Campaign> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ campaign: Campaign }>
  >(`/campaigns/${id}`);
  return response.data.data.campaign;
};

export const createCampaignRequest = async (
  payload: CampaignPayload
): Promise<Campaign> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ campaign: Campaign }>
  >("/campaigns", payload);
  return response.data.data.campaign;
};

export const updateCampaignRequest = async (
  id: string,
  payload: Partial<CampaignPayload>
): Promise<Campaign> => {
  const response = await apiClient.put<
    ApiSuccessResponse<{ campaign: Campaign }>
  >(`/campaigns/${id}`, payload);
  return response.data.data.campaign;
};

export const deleteCampaignRequest = async (id: string): Promise<void> => {
  await apiClient.delete(`/campaigns/${id}`);
};
