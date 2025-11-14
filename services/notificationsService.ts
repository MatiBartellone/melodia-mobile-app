import fetchWithAuth from "@/utils/fetchWithAuth";
import { NotificationsResponse } from "@/types/notification";
import { th } from "date-fns/locale";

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
      return data.count || 0;
    } catch (error) {
      console.error("Error in getUnreadCount:", error);
      return 0;
    }
  },

  
  async sendNotificationForSharedPlaylist(
    actorId: string,
    actorName: string,
    playlistName: string,
    targetUserId: string,
    imageUrl: string|null,
    playlistId: string
  ): Promise<void> {
    
    const contentType: string = "playlist";
    const title:string=`Escuchá ${playlistName} en Melodia!`;
    const body:string=`${actorName} te compartió su playlist ${playlistName}. ¡Escuchala ahora!`;
    const metadata = {
      sender_id: actorId,
      senderName: actorName,
      playlistId: playlistId,
      content_type: contentType,
      playlistName: playlistName
    };
    const response =await this.sendSharingNotification(
      actorId,
      targetUserId,
      imageUrl,
      metadata,
      title,
      body
    );
    if (!response || !response.ok){
      console.error("Error sending notification for playlist share:", response?.status, await response?.text());
      throw new Error("¡Uy! Parece que hubo un problema al compartir la playlist.");
    }
  },

  async sendNotificationForSharedSong(
    actorId: string,
    actorName: string,
    songName: string,
    targetUserId: string,
    imageUrl: string|null,
    collectionId: string,
  ): Promise<void> {
    
    const contentType: string = "song";
    const title:string=`Escuchá ${songName} en Melodia!`;
    const body:string=`${actorName} te compartió la canción ${songName}. ¡Escuchala ahora!`;
    const metadata = {
      sender_id: actorId,
      senderName: actorName,
      collectionId: collectionId,
      content_type: contentType,
      albumName: songName
    };
    const response =await this.sendSharingNotification(
      actorId,
      targetUserId,
      imageUrl,
      metadata,
      title,
      body
    );

    if (!response || !response.ok){
      console.warn("Error sending notification for shared song :", response?.status, await response?.text());
      throw new Error("¡Uy! Parece que hubo un problema al compartir la canción.");
    }
  },

  async sendSharingNotification(
    actorId: string,
    targetUserId: string,
    imageUrl: string|null,
    metadata: Record<string, any>,
    title: string,
    body: string,

  ): Promise<Response|null> {

    const bodyContent = {
      event_type: "content_shared",
      actorId: actorId,
      targetUserIds: [targetUserId],
      title: title,
      body: body,
      image_url: imageUrl,
      metadata: metadata,
    };

    try {
      const response = await fetch(NOTIFICATIONS_BASE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-service-token": "melodia-s2s",
        },
        body: JSON.stringify(bodyContent),
      });
      return response;
    } catch (error) {
      return null;
    }
  }


};

export default notificationsService;
