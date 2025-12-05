import fetchWithAuth from "@/utils/fetchWithAuth";

const RECOMMENDATIONS_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/recommendations";

interface DiscoverWeekly {
  id: string;
  title: string;
  subtitle: string;
  cover_url?: string;
  badge: string;
  song_ids: string[];
  songs: any[];
  song_count: number;
  week_number: number;
  year: number;
  generated_at?: string;
}

interface DailyMix {
  id: string;
  title: string;
  subtitle: string;
  cover_url?: string;
  badge: string;
  song_ids: string[];
  songs: any[];
  song_count: number;
  mix_number: number;
  cluster_name: string;
  generated_at?: string;
  representative_artists?: string[];
}

interface MadeForYouResponse {
  discover_weekly?: DiscoverWeekly;
  daily_mixes: DailyMix[];
  total_items: number;
}

interface SongRadio {
  id: string;
  type: string;
  seed_song_id: string;
  seed_song_title: string;
  seed_artist_name: string;
  title: string;
  description: string;
  songs: any[];
  song_ids: string[];
  song_count: number;
}

const formatError = async (response: Response, errorMessage: string) => {
  try {
    const errorData = await response.json();
    errorMessage =
      errorData.detail ||
      errorData.message ||
      errorData.error ||
      errorMessage;
  } catch (parseError) {
    errorMessage = `Error ${response.status}: ${response.statusText}`;
  }
  throw new Error(errorMessage);
};

export const recommendationsService = {
  /**
   * Obtiene la sección completa Made For You (Discover Weekly + Daily Mixes)
   */
    async getMadeForYou(): Promise<MadeForYouResponse> {
      const url = `${RECOMMENDATIONS_BASE}/made-for-you`;
      console.log('🔍 Calling:', url);
      
      const response = await fetchWithAuth(url);
      console.log('📡 Response status:', response.status);
      console.log('📡 Response headers:', response.headers);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.log('❌ Error response:', errorText);
        await formatError(response, "Error al obtener Made For You");
      }
      const data = await response.json();
      console.log('✅ Data received:', data);
      return data;
    },

  /**
   * Obtiene solo Discover Weekly
   */
  async getDiscoverWeekly(): Promise<DiscoverWeekly> {
    const response = await fetchWithAuth(`${RECOMMENDATIONS_BASE}/made-for-you/discover-weekly`);
    if (!response.ok) {
      await formatError(response, "Error al obtener Discover Weekly");
    }
    const data = await response.json();
    return data;
  },

  /**
   * Obtiene solo Daily Mixes
   */
  async getDailyMixes(): Promise<DailyMix[]> {
    const response = await fetchWithAuth(`${RECOMMENDATIONS_BASE}/made-for-you/daily-mixes`);
    if (!response.ok) {
      await formatError(response, "Error al obtener Daily Mixes");
    }
    const data = await response.json();
    return data;
  },

  /**
   * Fuerza la regeneración completa de Made For You
   */
  async regenerateMadeForYou(): Promise<MadeForYouResponse> {
    const response = await fetchWithAuth(`${RECOMMENDATIONS_BASE}/made-for-you/regenerate`, {
      method: "POST",
    });
    if (!response.ok) {
      await formatError(response, "Error al regenerar Made For You");
    }
    const data = await response.json();
    return data;
  },

  /**
   * Regenera solo Discover Weekly
   */
  async regenerateDiscoverWeekly(): Promise<DiscoverWeekly> {
    const response = await fetchWithAuth(`${RECOMMENDATIONS_BASE}/made-for-you/discover-weekly/regenerate`, {
      method: "POST",
    });
    if (!response.ok) {
      await formatError(response, "Error al regenerar Discover Weekly");
    }
    const data = await response.json();
    return data;
  },

  /**
   * Regenera solo Daily Mixes
   */
  async regenerateDailyMixes(): Promise<DailyMix[]> {
    const response = await fetchWithAuth(`${RECOMMENDATIONS_BASE}/made-for-you/daily-mixes/regenerate`, {
      method: "POST",
    });
    if (!response.ok) {
      await formatError(response, "Error al regenerar Daily Mixes");
    }
    const data = await response.json();
    return data;
  },

  /**
   * Refresh incremental de recomendaciones basado en actividad del usuario.
   * event: { user_id, event_type: 'like'|'play'|'follow', item_id, metadata? }
   */
  async refreshFromActivity(event: { user_id: string; event_type: string; item_id: string; metadata?: Record<string, any>; }): Promise<any> {
    const response = await fetchWithAuth(`${RECOMMENDATIONS_BASE}/made-for-you/refresh-from-activity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(event),
    });
    if (!response.ok) {
      await formatError(response, "Error al refresh_from_activity");
    }
    return response.json();
  },

  /**
   * Genera radio desde una canción semilla
   */
  async createSongRadio(songId: string, targetCount: number = 50): Promise<SongRadio> {
    const response = await fetchWithAuth(
      `${RECOMMENDATIONS_BASE}/radio/song/${songId}?target_count=${targetCount}`,
      { method: "POST" }
    );
    if (!response.ok) {
      await formatError(response, "Error al crear radio de canción");
    }
    const data = await response.json();
    return data;
  },
};
