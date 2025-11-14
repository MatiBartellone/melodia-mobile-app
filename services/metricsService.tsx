import fetchWithAuth from "@/utils/fetchWithAuth";
import { UserActivityResponse } from "@/types/activity";
import { TopShortcutsResponse } from "@/types/home";

const METRICS_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics";

export const metricsService = {
  async getSongPlays(songId: string) {
    const res = await fetchWithAuth(`${METRICS_BASE}/song-plays/${songId}`);
    if (!res.ok) throw new Error("Error fetching song plays");
    return await res.json(); // SongPlayCountResponse
  },

  async getTopSongsByArtist(artistId: string) {
    const res = await fetchWithAuth(
      `${METRICS_BASE}/top-songs-by-artist/${artistId}`
    );
    if (!res.ok) throw new Error("Error fetching top songs by artist");
    return await res.json(); // TopSongsByArtistListResponse
  },

  async getTopCollectionsByArtist(collections_ids: string[]) {
    const res = await fetchWithAuth(`${METRICS_BASE}/top-collection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playlist_ids: collections_ids }),
    });
    if (!res.ok) throw new Error("Error fetching top collections by artist");
    return await res.json(); // TopSongsByArtistListResponse
  },

  async getMonthlyListeners(artistId: string) {
    const res = await fetchWithAuth(
      `${METRICS_BASE}/monthly-listeners/${artistId}`
    );
    if (!res.ok) throw new Error("Error fetching monthly listeners");
    return await res.json(); // MonthlyListenersResponse
  },

  async getArtistRanking(artistId: string) {
    const res = await fetchWithAuth(
      `${METRICS_BASE}/artist-ranking/${artistId}`
    );
    if (!res.ok) throw new Error("Error fetching artist ranking");
    return await res.json(); // ArtistRankingResponse
  },

  async getActiveUsers(intervalType: string, intervalValue: number) {
    const params = new URLSearchParams({
      interval_type: intervalType,
      interval_value: intervalValue.toString(),
    }).toString();
    const res = await fetchWithAuth(`${METRICS_BASE}/active-users?${params}`);
    if (!res.ok) throw new Error("Error fetching active users");
    return await res.json(); // MetricUsersResponse
  },

  async getRegisters(intervalType: string, intervalValue: number) {
    const params = new URLSearchParams({
      interval_type: intervalType,
      interval_value: intervalValue.toString(),
    }).toString();
    const res = await fetchWithAuth(`${METRICS_BASE}/registers?${params}`);
    if (!res.ok) throw new Error("Error fetching registers");
    return await res.json(); // MetricUsersResponse
  },

  async getRetention(
    intervalType: string,
    intervalValue: number,
    retentionType: string,
    retentionValue: number
  ) {
    const params = new URLSearchParams({
      interval_type: intervalType,
      interval_value: intervalValue.toString(),
      retention_type: retentionType,
      retention_value: retentionValue.toString(),
    }).toString();
    const res = await fetchWithAuth(`${METRICS_BASE}/retention?${params}`);
    if (!res.ok) throw new Error("Error fetching retention");
    return await res.json(); // RetentionResponse
  },

  async getUserActivity(userId: string, type?: string): Promise<UserActivityResponse> {
    const params = new URLSearchParams();
    if (type && type !== "") {
      params.append('event_type', type);
    }
    const queryString = params.toString();
    const url = `${METRICS_BASE}/user-activity/${userId}${queryString ? `?${queryString}` : ''}`;
    
    const res = await fetchWithAuth(url);
    if (!res.ok) throw new Error("Error fetching user activity");
    return await res.json();
  },

  async getShortcutsByUser(): Promise<TopShortcutsResponse> {
    const res = await fetchWithAuth(`${METRICS_BASE}/me/top-shortcuts`);
    if (!res.ok) throw new Error("Error fetching shortcuts by user");
    return await res.json();
  },
};
export default metricsService;
