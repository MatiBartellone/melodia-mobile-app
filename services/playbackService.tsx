import fetchWithAuth from "@/utils/fetchWithAuth";
import Constants from "expo-constants";

let PLAYBACK_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/playback" || "http://localhost:8006";

function resolveForEmulator(url: string) {
  try {
    const dbg = (Constants.manifest as any)?.debuggerHost || (Constants.manifest2 as any)?.debuggerHost;
    if (dbg) {
      const host = dbg.split(":")[0];
      return url.replace("localhost", host);
    }
  } catch (e) {
    // ignore
  }
  if (url.includes("localhost")) return url.replace("localhost", "10.0.2.2");
  return url;
}

PLAYBACK_BASE = resolveForEmulator(PLAYBACK_BASE);

export interface QueueLoadRequest {
  items: string[];
  index?: number | null; // matches server: *int `json:"index,omitempty"`
  source?: string | null; // server: *string `json:"source,omitempty"`
}

export interface QueueEnqueueRequest {
  items: string[];
  source?: string | null; // server: *string `json:"source,omitempty"`
}

export interface QueueSetCurrentRequest {
  index?: number | null; // server allows nil: *int `json:"index,omitempty"`
  position_ms?: number | null; // server: *int `json:"position_ms,omitempty"`
}

export interface QueueRemoveRequest {
  index: number;
}

export interface PlaybackItemResponse {
  item_id: string;
  source?: string | null;
  playback?: string | null;
  expires_in?: number | null;
}

export interface QueueResponse {
  id: string;
  user_id?: string | null;
  items?: string[] | null;
  sources?: string[] | null;
  current_index: number;
  current_position_ms?: number | null;
}

export interface QueueWindowResponse {
  items: PlaybackItemResponse[];
  current_index: number;
  global_current_index: number;
}

export interface HistorySong {
  song_id: string;
  title: string;
  artists_ids: string[];
  artists_names: string[];
  collection_id: string;
  collection_name: string;
  duration_ms: number;
  cover_url: string;
  genres: string[];
}

export interface HistoryItem {
  song: HistorySong;
  played_at: string;
  listened_for_ms: number;
  listened_from_name: string;
  listened_from_id: string;
}

export interface HistoryFilters {
  listened_from?: string;
  skip?: number;
  limit?: number;
  collection?: string;
  artist?: string;
  title?: string;
}

export const playbackService = {
  async load(userId: string, payload: QueueLoadRequest): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/load`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Playback load failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async enqueue(userId: string, payload: QueueEnqueueRequest): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/enqueue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Playback enqueue failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async enqueueFront(userId: string, payload: QueueEnqueueRequest): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/enqueue_front`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Playback enqueue front failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async next(userId: string, behavior?: string): Promise<PlaybackItemResponse> {
    const qs = behavior ? `?behavior=${encodeURIComponent(behavior)}` : "";
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/next${qs}`, { method: "POST" });
    if (!res.ok) throw new Error(`Playback next failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async prev(userId: string): Promise<PlaybackItemResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/prev`, { method: "POST" });
    if (!res.ok) throw new Error(`Playback prev failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async current(userId: string, prev = 0, next = 0): Promise<QueueWindowResponse> {
    const qs = `?prev=${encodeURIComponent(String(prev))}&next=${encodeURIComponent(String(next))}`;
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/current${qs}`, { method: "GET" });
    if (!res.ok) throw new Error(`Playback current failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async getQueue(userId: string, options?: { suppressSessionAlert?: boolean }): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}`, { method: 'GET', ...(options?.suppressSessionAlert ? { suppressSessionAlert: true } : {}) });
    if (!res.ok) throw new Error(`Playback getQueue failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async setCurrent(userId: string, payload: QueueSetCurrentRequest, options?: { suppressSessionAlert?: boolean }): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/set_current`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      ...(options?.suppressSessionAlert ? { suppressSessionAlert: true } : {}),
    });
    if (!res.ok) throw new Error(`Playback set current failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async remove(userId: string, payload: QueueRemoveRequest): Promise<{ status: string }> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/remove`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Playback remove failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async clear(userId: string): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/clear`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) throw new Error(`Playback clear failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async reorder(userId: string, request: QueueEnqueueRequest): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/reorder`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request)
    });
    if (!res.ok) throw new Error(`Playback reorder failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async getPlaybackHistory(
    filters: HistoryFilters = {}
  ): Promise<HistoryItem[]> {

    const params = new URLSearchParams();
    // Solo usar los nombres esperados por el backend
    const allowedKeys = ["search", "title", "artist", "collection", "listened_from", "skip", "limit"];
    Object.entries(filters).forEach(([key, value]) => {
      if (!allowedKeys.includes(key)) return;
      if (value === undefined || value === null) return;
      // Evitar enviar strings vacíos
      if (typeof value === 'string' && value.trim() === '') return;
      params.append(key, value.toString());
    });

    const queryString = params.toString();
    const url = `${PLAYBACK_BASE}/history`;
    const finalUrl = queryString ? `${url}?${queryString}` : url;
    const response = await fetchWithAuth(finalUrl);

    if (!response.ok) {
      throw new Error(`Playback getPlaybackHistory failed: ${response.status}|${await response.text()}`);
    }

    return response.json();
  },

  async postSongIntoHistory(
    songId: string,
    listenedForMs: number,
    listenedFromId: string,
    listenedFromName: string
  ): Promise<void> {

    const payload = {
      song_id: songId,
      listened_for_ms: listenedForMs,
      listened_from_id: listenedFromId,
      listened_from_name: listenedFromName
    };

    const res = await fetchWithAuth(`${PLAYBACK_BASE}/history/song`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Playback postSongIntoHistory failed: ${res.status}|${await res.text()}`);
    return;
  },

  async deletePlaybackHistory(): Promise<void> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/history`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(`Playback deletePlaybackHistory failed: ${res.status}|${await res.text()}`);
    return;
  },

  async getSongVideo(songId: string): Promise<PlaybackItemResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/songs/${encodeURIComponent(songId)}/video`, {
      method: "GET",
    });
    if (!res.ok) throw new Error(`Playback getSongVideo failed: ${res.status}|${await res.text()}`);
    return res.json();
  }

};

export default playbackService;
