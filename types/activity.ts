export type ActivityEventType = "save_song" | "follow_user" | "like_song";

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
