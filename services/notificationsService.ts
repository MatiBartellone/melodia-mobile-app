import fetchWithAuth from "@/utils/fetchWithAuth";
import { NotificationsResponse } from "@/types/notification";

const NOTIFICATIONS_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/users/notifications" || "http://localhost:8008";

export const notificationsService = {
  async getNotifications(
    limit = 20,
    offset = 0,
    unreadOnly = false
  ): Promise<NotificationsResponse | null> {
    try {
      const params = new URLSearchParams({
        limit: String(limit),
        offset: String(offset),
        unread_only: String(unreadOnly),
      });
      const url = `${NOTIFICATIONS_BASE}?${params.toString()}`;
      const res = await fetchWithAuth(url);
      if (!res.ok) {
        console.error("Error fetching notifications:", res.status, await res.text());
        return null;
      }
      return res.json();
    } catch (error) {
      console.error("Error in getNotifications:", error);
      return null;
    }
  },

  async markAsRead(notificationId: string): Promise<boolean> {
    try {
      const url = `${NOTIFICATIONS_BASE}/${notificationId}/read`;
      const res = await fetchWithAuth(url, { method: "PATCH" });
      if (!res.ok) {
        console.error("Error marking notification as read:", res.status, await res.text());
        return false;
      }
      return true;
    } catch (error) {
      console.error("Error in markAsRead:", error);
      return false;
    }
  },

  async markAsClicked(notificationId: string): Promise<boolean> {
    try {
      const url = `${NOTIFICATIONS_BASE}/${notificationId}/clicked`;
      const res = await fetchWithAuth(url, { method: "PATCH" });
      if (!res.ok) {
        console.error("Error marking notification as clicked:", res.status, await res.text());
        return false;
      }
      return true;
    } catch (error) {
      console.error("Error in markAsClicked:", error);
      return false;
    }
  },

  async markAllAsRead(): Promise<boolean> {
    try {
      const url = `${NOTIFICATIONS_BASE}/read-all`;
      const res = await fetchWithAuth(url, { method: "PATCH" });
      if (!res.ok) {
        console.error("Error marking all as read:", res.status, await res.text());
        return false;
      }
      return true;
    } catch (error) {
      console.error("Error in markAllAsRead:", error);
      return false;
    }
  },

  async deleteNotification(notificationId: string): Promise<boolean> {
    try {
      const url = `${NOTIFICATIONS_BASE}/${notificationId}`;
      const res = await fetchWithAuth(url, { method: "DELETE" });
      if (!res.ok) {
        console.error("Error deleting notification:", res.status, await res.text());
        return false;
      }
      return true;
    } catch (error) {
      console.error("Error in deleteNotification:", error);
      return false;
    }
  },

  async getUnreadCount(): Promise<number> {
    try {
      const url = `${NOTIFICATIONS_BASE}/unread-count`;
      const res = await fetchWithAuth(url);
      if (!res.ok) {
        console.error("Error fetching unread count:", res.status, await res.text());
        return 0;
      }
      const data = await res.json();
      return data.unread_count || 0;
    } catch (error) {
      console.error("Error in getUnreadCount:", error);
      return 0;
    }
  },
};

export default notificationsService;
