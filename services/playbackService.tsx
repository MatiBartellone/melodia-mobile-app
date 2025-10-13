import fetchWithAuth from "@/utils/fetchWithAuth";
import Constants from "expo-constants";

let PLAYBACK_BASE = process.env.EXPO_PUBLIC_PLAYBACK_SERVICE_URL || "http://localhost:8006";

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
}

export interface QueueEnqueueRequest {
  items: string[];
}

export interface QueueSetCurrentRequest {
  index?: number | null; // server allows nil: *int `json:"index,omitempty"`
  song_id?: string | null; // server: *string `json:"song_id,omitempty"`
  position_ms?: number | null; // server: *int `json:"position_ms,omitempty"`
}

export interface QueueRemoveRequest {
  index: number;
}

export interface PlaybackItemResponse {
  item_id: string;
  playback?: string | null;
  expires_in?: number | null;
}

export interface QueueResponse {
  id: string;
  user_id?: string | null;
  items?: string[] | null;
  current_index: number;
  current_position_ms?: number | null;
}

export interface QueueWindowResponse {
  items: PlaybackItemResponse[];
  current_index: number;
  global_current_index: number;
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

  async getQueue(userId: string): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}`, { method: 'GET' });
    if (!res.ok) throw new Error(`Playback getQueue failed: ${res.status}|${await res.text()}`);
    return res.json();
  },

  async setCurrent(userId: string, payload: QueueSetCurrentRequest): Promise<QueueResponse> {
    const res = await fetchWithAuth(`${PLAYBACK_BASE}/queue/${encodeURIComponent(userId)}/set_current`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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
};

export default playbackService;
