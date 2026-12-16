import {
  ApiSuccessResponse,
  ConnectedIntegrationItem,
  ContentItem,
  IntegrationProvider,
  PublishingRecordItem,
  PublishTargetProvider
} from "../types";
import { apiClient } from "./api";

export const listIntegrationsRequest = async (): Promise<
  ConnectedIntegrationItem[]
> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ integrations: ConnectedIntegrationItem[] }>
  >("/integrations");
  return response.data.data.integrations;
};

export const startLinkedInConnectRequest = async (): Promise<string> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ authorizationUrl: string }>
  >("/integrations/linkedin/connect");
  return response.data.data.authorizationUrl;
};

export const testLinkedInRequest = async (): Promise<{
  validation: { connected: boolean; details: string };
  integration: ConnectedIntegrationItem | null;
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      validation: { connected: boolean; details: string };
      integration: ConnectedIntegrationItem | null;
    }>
  >("/integrations/linkedin/test");
  return response.data.data;
};

export const testWordPressRequest = async (payload: {
  siteUrl: string;
  username: string;
  applicationPassword: string;
}): Promise<{
  siteInfo: {
    siteName: string;
    siteUrl: string;
    authenticatedUser: { name: string };
  };
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      siteInfo: {
        siteName: string;
        siteUrl: string;
        authenticatedUser: { name: string };
      };
    }>
  >("/integrations/wordpress/test", payload);
  return response.data.data;
};

export const connectWordPressRequest = async (payload: {
  siteUrl: string;
  username: string;
  applicationPassword: string;
}): Promise<{
  integration: ConnectedIntegrationItem;
  siteInfo: { siteName: string; siteUrl: string };
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      integration: ConnectedIntegrationItem;
      siteInfo: { siteName: string; siteUrl: string };
    }>
  >("/integrations/wordpress/connect", payload);
  return response.data.data;
};

export const testSavedWordPressRequest = async (): Promise<{
  validation: { connected: boolean; details: string };
  integration: ConnectedIntegrationItem | null;
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      validation: { connected: boolean; details: string };
      integration: ConnectedIntegrationItem | null;
    }>
  >("/integrations/wordpress/test-saved");
  return response.data.data;
};

export const disconnectIntegrationRequest = async (
  provider: IntegrationProvider
): Promise<ConnectedIntegrationItem> => {
  const response = await apiClient.delete<
    ApiSuccessResponse<{ integration: ConnectedIntegrationItem }>
  >(`/integrations/${provider}`);
  return response.data.data.integration;
};

export const publishNowRequest = async (payload: {
  contentId: string;
  targetProvider: PublishTargetProvider;
  publishAsDraft?: boolean;
}): Promise<{
  content: ContentItem;
  publishingRecord: PublishingRecordItem;
  result: {
    externalPostId: string;
    externalPostUrl?: string;
    providerName: string;
    isSimulated: boolean;
    message: string;
  };
}> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{
      content: ContentItem;
      publishingRecord: PublishingRecordItem;
      result: {
        externalPostId: string;
        externalPostUrl?: string;
        providerName: string;
        isSimulated: boolean;
        message: string;
      };
    }>
  >("/publish", payload);
  return response.data.data;
};

export const listPublishingRecordsRequest = async (
  contentId?: string
): Promise<PublishingRecordItem[]> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ records: PublishingRecordItem[] }>
  >("/publish/records", { params: contentId ? { contentId } : undefined });
  return response.data.data.records;
};
