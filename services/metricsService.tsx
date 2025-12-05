import fetchWithAuth from "@/utils/fetchWithAuth";
import { UserActivityResponse } from "@/types/activity";
import { TopShortcutsResponse } from "@/types/home";
import { MyTopArtistsLikedResponse } from "@/types/playlist";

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

  async getTopCollectionsByArtist(artistId: string) {
    const res = await fetchWithAuth(`${METRICS_BASE}/top-collections-by-artist/${artistId}`);
    if (!res.ok) throw new Error("Error fetching top collections by artist");
    return await res.json(); // TopCollectionsByArtistResponse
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

  async getMyTopLikedArtists(): Promise<MyTopArtistsLikedResponse> {
    const res = await fetchWithAuth(`${METRICS_BASE}/me/top-liked-artists`);
    if (!res.ok) throw new Error("Error fetching top liked artists: " + res.statusText);
    return {top_artists_liked: await res.json()};
  },

  async getMyTopArtistsReproduced(): Promise<string[]> {
    const res = await fetchWithAuth(`${METRICS_BASE}/me/top-artists-reproduced`);
    if (!res.ok) throw new Error("Error fetching top reproduced artists: " + res.statusText);
    const data = await res.json();
    return data.map((item: { id: string; type_item: string }) => item.id);
  },

  async fetchSimilarArtists(randomArtistId: string): Promise<string[]> {
    console.log("Random Artist ID selected for similarity:", randomArtistId);
    try {
      const catalogService = (await import("./catalogService")).default;
      const similarArtists = await catalogService.getAristsSimilarByArtist(randomArtistId);
      const similarArtistIds = similarArtists.map(artist => artist.artist_id);
      console.log("Similar Artists:", similarArtistIds);
      return similarArtistIds;
    } catch (error) {
      console.error("Error fetching similar artists:", error);
      return [];
    }
  },
  
  async getMyArtistsAffinity(n: number = 10): Promise<string[]> {
    const [likedArtistsResponse, reproducedArtists] = await Promise.all([
      this.getMyTopLikedArtists(),
      this.getMyTopArtistsReproduced()
    ]);

    console.log("Liked Artists Response:", likedArtistsResponse);
    console.log("Reproduced Artists:", reproducedArtists);

    const idCounts = new Map<string, number>();

    likedArtistsResponse.top_artists_liked.forEach(artistInfo => {
      idCounts.set(artistInfo.artist_id, (idCounts.get(artistInfo.artist_id) || 0) + 1);
    });

    reproducedArtists.forEach(id => {
      idCounts.set(id, (idCounts.get(id) || 0) + 1);
    });

    const frequency2Ids: string[] = [];
    const frequency1Ids: string[] = [];

    idCounts.forEach((count, id) => {
      if (count === 2) {
        frequency2Ids.push(id);
      } else if (count === 1) {
        frequency1Ids.push(id);
      }
    });

    console.log("Frequency 2 IDs:", frequency2Ids);
    console.log("Frequency 1 IDs:", frequency1Ids);

    const combinedIds = [...frequency2Ids, ...frequency1Ids];
    const uniqueCombinedIds = Array.from(new Set(combinedIds));

    if (uniqueCombinedIds.length >= n) {
      console.log("Combined IDs meet or exceed n, skipping similarity fetch:", uniqueCombinedIds);
      return uniqueCombinedIds.slice(0, n);
    }

    let similarArtistIds: string[] = [];
    if (frequency2Ids.length > 0) {
      const randomIndex = Math.floor(Math.random() * frequency2Ids.length);
      const randomArtistId = frequency2Ids[randomIndex];
      similarArtistIds = await this.fetchSimilarArtists(randomArtistId);
    }

    if (frequency2Ids.length === 0 && frequency1Ids.length > 0) {
      const randomIndex = Math.floor(Math.random() * frequency1Ids.length);
      const randomArtistId = frequency1Ids[randomIndex];
      similarArtistIds = await this.fetchSimilarArtists(randomArtistId);
    }

    const result = [...similarArtistIds, ...frequency2Ids, ...frequency1Ids];
    console.log("Final combined artist IDs:", result);
    console.log("Total artists:", result.length);

    const uniqueResult = Array.from(new Set([...similarArtistIds, ...frequency2Ids, ...frequency1Ids]));
    console.log("Final unique combined artist IDs:", uniqueResult);
    console.log("Total unique artists:", uniqueResult.length);

    return uniqueResult.slice(0, n);
  },
  

};
export default metricsService;
