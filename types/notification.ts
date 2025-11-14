export type NotificationType =
  | "new_release"
  | "playlist_published"
  | "content_shared"
  | "new_follower"
  | "playlist_liked";

export interface NotificationData {
  // Para new_release
  collectionId?: string;
  artistId?: string;
  artistName?: string;
  albumName?: string;

  // Para playlist_published
  playlistId?: string;
  userId?: string;
  userName?: string;
  playlistName?: string;

  // Para content_shared (puede ser canción o playlist)
  senderId?: string;
  senderName?: string;
  // Si tiene playlistId es playlist, si tiene collectionId es álbum/canción

  // Para new_follower
  followerId?: string;
  followerName?: string;
  followerPhoto?: string;

  // Para playlist_liked
  likerId?: string;
  likerName?: string;
  // playlistId y playlistName se usan de arriba
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  imageUrl: string | null;
  data: NotificationData;
  createdAt: string;
  sentAt: string | null;
  readAt: string | null;
  clickedAt: string | null;
}

export interface NotificationsResponse {
  notifications: Notification[];
  total: number;
  limit: number;
  offset: number;
}
