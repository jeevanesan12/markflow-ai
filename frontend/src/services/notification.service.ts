import { ApiSuccessResponse, NotificationItem } from "../types";
import { apiClient } from "./api";

export const listNotificationsRequest = async (): Promise<{
  notifications: NotificationItem[];
  unreadCount: number;
}> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{
      notifications: NotificationItem[];
      unreadCount: number;
    }>
  >("/notifications");
  return response.data.data;
};

export const markNotificationReadRequest = async (
  id: string
): Promise<NotificationItem> => {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ notification: NotificationItem }>
  >(`/notifications/${id}/read`);
  return response.data.data.notification;
};

export const markAllNotificationsReadRequest = async (): Promise<void> => {
  await apiClient.patch("/notifications/read-all");
};
