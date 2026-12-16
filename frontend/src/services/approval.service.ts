import {
  ApiSuccessResponse,
  ApprovalRecord,
  ContentItem,
  ScheduledPostItem,
  WorkflowHistoryEntry
} from "../types";
import { apiClient } from "./api";

export const submitForApprovalRequest = async (
  contentId: string,
  note?: string
): Promise<{ approval: ApprovalRecord; content: ContentItem }> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ approval: ApprovalRecord; content: ContentItem }>
  >(`/approvals/submit/${contentId}`, { note });
  return response.data.data;
};

export const listPendingApprovalsRequest = async (): Promise<
  ApprovalRecord[]
> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ approvals: ApprovalRecord[] }>
  >("/approvals/pending");
  return response.data.data.approvals;
};

export const listApprovalHistoryRequest = async (
  contentId?: string
): Promise<{
  approvals: ApprovalRecord[];
  history: WorkflowHistoryEntry[];
}> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{
      approvals: ApprovalRecord[];
      history: WorkflowHistoryEntry[];
    }>
  >("/approvals/history", { params: contentId ? { contentId } : undefined });
  return response.data.data;
};

export const getApprovalDetailsRequest = async (
  approvalId: string
): Promise<{
  approval: ApprovalRecord;
  history: WorkflowHistoryEntry[];
  scheduledPosts: ScheduledPostItem[];
}> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{
      approval: ApprovalRecord;
      history: WorkflowHistoryEntry[];
      scheduledPosts: ScheduledPostItem[];
    }>
  >(`/approvals/${approvalId}`);
  return response.data.data;
};

export const approveContentRequest = async (
  approvalId: string,
  feedback?: string
): Promise<{ approval: ApprovalRecord; content: ContentItem }> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ approval: ApprovalRecord; content: ContentItem }>
  >(`/approvals/${approvalId}/approve`, { feedback });
  return response.data.data;
};

export const rejectContentRequest = async (
  approvalId: string,
  feedback: string
): Promise<{ approval: ApprovalRecord; content: ContentItem }> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ approval: ApprovalRecord; content: ContentItem }>
  >(`/approvals/${approvalId}/reject`, { feedback });
  return response.data.data;
};

export const requestRevisionRequest = async (
  approvalId: string,
  feedback: string
): Promise<{ approval: ApprovalRecord; content: ContentItem }> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ approval: ApprovalRecord; content: ContentItem }>
  >(`/approvals/${approvalId}/request-revision`, { feedback });
  return response.data.data;
};

export const resubmitApprovalRequest = async (
  approvalId: string,
  note?: string
): Promise<{ approval: ApprovalRecord; content: ContentItem }> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ approval: ApprovalRecord; content: ContentItem }>
  >(`/approvals/${approvalId}/resubmit`, { note });
  return response.data.data;
};
