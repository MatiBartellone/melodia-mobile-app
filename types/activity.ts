export type ActivityEventType = "save_song" | "follow_user" | "like_song" | "play_song" | "play_playlist" | "share_song" | "share_playlist";

export interface RecentUserEvent {
  event_type: ActivityEventType;
  timestamp: string;
  target_id: string | null;
  song_id: string | null;
  playlist_id: string | null;
}

export interface UserActivityResponse {
  user_id: string;
  events: RecentUserEvent[];
}

export interface FriendActivity extends RecentUserEvent {
  user: {
    id: string;
    username: string;
    profilePhoto?: string;
  };
  // Información enriquecida
  songInfo?: {
    title: string;
    artists_names: string[];
    album_id?: string;
    cover?: string;
    collection_id?: string;
    collection_name?: string;
  };
  targetUserInfo?: {
    username: string;
    profilePhoto?: string;
  };
  playlistInfo?: {
    title: string;
  };
}

export type ActivityFilter = "all" | "save_song" | "follow_user" | "like_song" | "play" | "share";
