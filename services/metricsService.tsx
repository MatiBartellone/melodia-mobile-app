

import fetchWithAuth from "@/utils/fetchWithAuth";
import { UserActivityResponse } from "@/types/activity";

const METRICS_BASE = process.env.EXPO_PUBLIC_METRICS_SERVICE_URL + "/metrics";

export const metricsService = {
  async getSongPlays(songId: string) {
    const res = await fetchWithAuth(`${METRICS_BASE}/song-plays/${songId}`);
    if (!res.ok) throw new Error("Error fetching song plays");
    return await res.json(); // SongPlayCountResponse
  },

  async getTopSongsByArtist(artistId: string) {
    const res = await fetchWithAuth(`${METRICS_BASE}/top-songs-by-artist/${artistId}`);
    if (!res.ok) throw new Error("Error fetching top songs by artist");
    return await res.json(); // TopSongsByArtistListResponse
  },

  async getMonthlyListeners(artistId: string) {
    const res = await fetchWithAuth(`${METRICS_BASE}/monthly-listeners/${artistId}`);
    if (!res.ok) throw new Error("Error fetching monthly listeners");
    return await res.json(); // MonthlyListenersResponse
  },

  async getArtistRanking(artistId: string) {
    const res = await fetchWithAuth(`${METRICS_BASE}/artist-ranking/${artistId}`);
    if (!res.ok) throw new Error("Error fetching artist ranking");
    return await res.json(); // ArtistRankingResponse
  },

  async getUserActivity(userId: string): Promise<UserActivityResponse> {
    const res = await fetchWithAuth(`${METRICS_BASE}/user-activity/${userId}`);
    if (!res.ok) throw new Error("Error fetching user activity");
    return await res.json();
  }
};