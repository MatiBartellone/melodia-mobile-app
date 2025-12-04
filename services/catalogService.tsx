import fetchWithAuth from "@/utils/fetchWithAuth";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from 'expo-file-system/legacy';

import Constants from "expo-constants";
import { createUnknownSong, Song } from "@/types/song";
import type { Collection } from "@/types/collection";
import { NewReleasesFromArtistsResponse } from "@/types/home";

// Resolve catalog service URL for emulator/device. If env var is provided use it,
// otherwise default to localhost:8004. When running in Expo on a device/emulator,
// replace 'localhost' with the host machine IP taken from the debuggerHost so
// network calls reach your local backend.
let CATALOG_SERVICE_URL =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/catalog" || "http://localhost:8004";

function resolveForEmulator(url: string) {
  // Android emulator (AVD) uses 10.0.2.2 to reach host machine's localhost
  // Use debuggerHost when available to support Expo tunnel/dev client
  try {
    const dbg =
      (Constants.manifest as any)?.debuggerHost ||
      (Constants.manifest2 as any)?.debuggerHost;
    if (dbg) {
      const host = dbg.split(":")[0];
      return url.replace("localhost", host);
    }
  } catch (e) {
    // ignore
  }
  // fallback for Android emulator
  if (url.includes("localhost")) return url.replace("localhost", "10.0.2.2");
  return url;
}

CATALOG_SERVICE_URL = resolveForEmulator(CATALOG_SERVICE_URL);

export function getCatalogBaseUrl() {
  return CATALOG_SERVICE_URL;
}

type UUID = string;

export interface CollectionCreateRequest {
  title: string;
  type: string; // album | single | compilation
  artists_ids?: UUID[];
  artists_names?: string[];
  description?: string | null;
  regions?: string[]; // codes e.g. ["AR","CL"]
  genres?: string[];
  state?: string | null;
}

export interface SongCreateRequest {
  title: string;
  artists_ids?: UUID[];
  artists_names?: string[];
  collection_id?: string | null;
  track_number?: number | null;
  has_video?: boolean | null;
  anticipated?: boolean | null;
  regions?: string[];
  genres?: string[];
}

interface CreateIdResponse {
  id: string;
}

export interface CollectionPublishRequest {
  publish_date?: string | null; // ISO 8601 e.g. "2020-01-01T00:00:00Z"
}

export interface ArtistPick {
  collection_id: string;
  message?: string;
}

export interface ArtistSimilar {
  artist_id: string;
  similarity: number;
}

const allowedAudioMimes = ["audio/mpeg", "audio/mp3"];

const getAccessToken = async (): Promise<string | null> =>
  await SecureStore.getItemAsync("access_token");

const handleJsonResponse = async (response: Response) => {
  const text = await response.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (e) {
    // no es json
  }

  if (!response.ok) {
    const msg =
      (json && (json.detail || json.message || json.error)) ||
      text ||
      response.statusText;
    throw new Error(`${response.status}|${msg}`);
  }

  // devolver json si existe, sino texto
  return json ?? text;
};

export const catalogService = {
  // Simple in-memory cache for song metadata to avoid refetching when the UI
  // repeatedly opens the queue. Uses a TTL to avoid serving stale data and a
  // pendingFetches map to dedupe concurrent requests for the same id.
  _songCache: new Map<string, { ts: number; data: any }>(),
  _pendingFetches: new Map<string, Promise<any>>(),
  CACHE_TTL_MS: 1000 * 60 * 2, // 2 minutes
  // === Helpers ===
  async authHeaders(): Promise<Record<string, string>> {
    const token = await getAccessToken();
    return token
      ? { Authorization: `Bearer ${token}`, Accept: "application/json" }
      : { Accept: "application/json" };
  },

  // === Collections ===
  async createCollection(
    payload: CollectionCreateRequest
  ): Promise<CreateIdResponse> {
    const headers = {
      "Content-Type": "application/json",
      ...(await this.authHeaders()),
    };

    const res = await fetchWithAuth(`${CATALOG_SERVICE_URL}/collection/`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    return await handleJsonResponse(res);
  },

  /**
   * POST /collection/{id}/publish
   * Body: { publish_date?: string }  (según swagger)
   */
  async publishCollection(
    id: string,
    publishDate?: string | null
  ): Promise<any> {
    const headers = {
      "Content-Type": "application/json",
      ...(await this.authHeaders()),
    };

    // The backend expects a JSON payload (it calls ShouldBindJSON). Always send
    // a JSON object. If publishDate is not provided, send an empty object so
    // binding succeeds and publish_date will be nil on the server side.
    const body: CollectionPublishRequest = publishDate
      ? { publish_date: publishDate }
      : {};

    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(id)}/publish`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      }
    );

    return await handleJsonResponse(res);
  },

  /**
   * POST /collection/{id}/schedule  (sin body)
   */
  async scheduleCollection(
    id: string,
    publishDateIso?: string | null
  ): Promise<any> {
    // Backend ScheduleCollection expects a JSON body with publish_date.
    const headers = {
      "Content-Type": "application/json",
      ...(await this.authHeaders()),
    };

    const body = publishDateIso ? { publish_date: publishDateIso } : {};

    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(id)}/schedule`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      }
    );

    return await handleJsonResponse(res);
  },

  // === Songs (multipart required) ===
  /**
   * Crea canción con multipart/form-data: campo "metadata" (JSON string) + "file"
   * file: { uri, name, type } típico de RN/Expo
   *
   * IMPORTANTE: tu handler requiere multipart y valida mime == audio/mpeg|audio/mp3
   */
  async createSongWithFile(
    metadata: SongCreateRequest,
    file: { uri: string; name: string; type: string }
  ): Promise<CreateIdResponse> {
    // quick client-side mime check (coincide con handler)
    if (!allowedAudioMimes.includes(file.type)) {
      throw new Error(
        `invalid-mime|expected one of ${allowedAudioMimes.join(", ")}, got: ${file.type
        }`
      );
    }

    const token = await getAccessToken();
    const form = new FormData();

    form.append("metadata", JSON.stringify(metadata) as any);
    // RN expects this shape for files. Keep ts-ignore to allow the object.
    // @ts-ignore
    form.append("file", {
      uri: file.uri,
      name: file.name,
      type: file.type,
    });

    const headers: Record<string, string> = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      // NO Content-Type: let fetch / RN set multipart boundary
      Accept: "application/json",
    };

    const res = await fetchWithAuth(`${CATALOG_SERVICE_URL}/songs/`, {
      method: "POST",
      headers,
      body: form as any,
    });

    return await handleJsonResponse(res);
  },

  // Upload collection cover (multipart/form-data)
  async uploadCollectionCover(
    collectionId: string,
    file: { uri: string; name: string; type: string }
  ): Promise<any> {
    const allowedImageMimes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];
    let mime = file.type;
    // Some platforms return generic 'image' or undefined; try to infer from filename
    if (!mime || mime === "image") {
      const ext = (file.name || file.uri || "").split(".").pop()?.toLowerCase();
      switch (ext) {
        case "jpg":
        case "jpeg":
          mime = "image/jpeg";
          break;
        case "png":
          mime = "image/png";
          break;
        case "webp":
          mime = "image/webp";
          break;
        default:
          // default to jpeg (most common)
          mime = "image/jpeg";
      }
    }
    if (!allowedImageMimes.includes(mime)) {
      throw new Error(
        `invalid-mime|expected one of ${allowedImageMimes.join(
          ", "
        )}, got: ${mime}`
      );
    }

    const token = await getAccessToken();
    const form = new FormData();
    // @ts-ignore
    form.append("file", { uri: file.uri, name: file.name, type: mime });

    const headers: Record<string, string> = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
    };

    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(
        collectionId
      )}/cover`,
      {
        method: "POST",
        headers,
        body: form as any,
      }
    );

    return await handleJsonResponse(res);
  },


  // Upload video for a song (multipart/form-data)
  async uploadVideo(
    songId: string,
    file: { uri: string; name: string; type: string }
  ): Promise<any> {
    if (file.type !== "video/mp4") {
      throw new Error("invalid-mime|expected video/mp4");
    }

    const token = await getAccessToken();
    const form = new FormData();
    // @ts-ignore
    form.append("file", { uri: file.uri, name: file.name, type: file.type });

    const headers: Record<string, string> = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
    };

    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/songs/${encodeURIComponent(songId)}/video`,
      {
        method: "POST",
        headers,
        body: form as any,
      }
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Error uploading video: ${text}`);
    }
    return true;
  },

  // === Regions & Genres ===
  async availableRegions(): Promise<any> {
    const headers = await this.authHeaders();
    const res = await fetchWithAuth(`${CATALOG_SERVICE_URL}/available-regions`, {
      method: "GET",
      headers,
    });
    return await handleJsonResponse(res);
  },

  async availableGenres(): Promise<any> {
    const headers = await this.authHeaders();
    const res = await fetchWithAuth(`${CATALOG_SERVICE_URL}/available-genres`, {
      method: "GET",
      headers,
    });
    return await handleJsonResponse(res);
  },

  // List collections for an artist (optionally filtered by state)
  async listCollectionsByArtist(
    artistID: string,
    state?: string
  ): Promise<any> {
    const headers = await this.authHeaders();
    const qs = state ? `?state=${encodeURIComponent(state)}` : "";
    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/collection/artist/${encodeURIComponent(
        artistID
      )}${qs}`,
      {
        method: "GET",
        headers,
      }
    );
    const json = await handleJsonResponse(res);
    // normalize to legacy client shape: set `cover` from `cover_url` if present
    if (json && json.items && Array.isArray(json.items)) {
      json.items = json.items.map((it: any) => ({
        ...it,
        cover: it.cover ?? it.cover_url ?? null,
      }));
    }
    return json;
  },

  // List songs for a collection
  async listCollectionSongs(collectionID: string): Promise<any> {
    const headers = await this.authHeaders();
    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(
        collectionID
      )}/songs`,
      {
        method: "GET",
        headers,
      }
    );
    return await handleJsonResponse(res);
  },

  // Get collection by id
  async getCollectionById(collectionID: string): Promise<any> {
    const headers = await this.authHeaders();
    const url = `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(
      collectionID
    )}`;
    const res = await fetchWithAuth(url, {
      method: "GET",
      headers,
    });
    return await handleJsonResponse(res);
  },

  // Get presigned playback URL for a song
  async getSongPlayback(
    songID: string,
    ttlSeconds?: number
  ): Promise<{ playback: string; expires_in: number }> {
    const headers = await this.authHeaders();
    const qs = ttlSeconds
      ? `?ttl=${encodeURIComponent(String(ttlSeconds))}`
      : "";
    const url = `${CATALOG_SERVICE_URL}/songs/${encodeURIComponent(
      songID
    )}/playback${qs}`;
    const res = await fetchWithAuth(url, {
      method: "GET",
      headers,
    });
    return await handleJsonResponse(res);
  },

  // Get song metadata by id
  async getSongById(songID: string): Promise<any> {
    // Check cache first
    try {
      const cached = this._songCache.get(songID);
      if (cached && Date.now() - cached.ts < this.CACHE_TTL_MS) {
        return cached.data;
      }
    } catch (e) {
      // ignore cache errors
    }

    // Deduplicate concurrent fetches
    const pending = this._pendingFetches.get(songID);
    if (pending) return pending;

    const fetchPromise = (async () => {
      const headers = await this.authHeaders();
      const url = `${CATALOG_SERVICE_URL}/songs/${encodeURIComponent(songID)}`;
      const res = await fetchWithAuth(url, { method: "GET", headers });
      const json = await handleJsonResponse(res);
      try {
        this._songCache.set(songID, { ts: Date.now(), data: json });
      } catch (e) {
        // ignore cache set errors
      }
      this._pendingFetches.delete(songID);
      return json;
    })();

    this._pendingFetches.set(songID, fetchPromise);
    return fetchPromise;
  },

  // Update song (partial). Accepts fields like { track_number: 2 }
  async updateSong(songId: string, payload: any): Promise<any> {
    const headers = {
      "Content-Type": "application/json",
      ...(await this.authHeaders()),
    };
    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/songs/${encodeURIComponent(songId)}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
      }
    );
    return await handleJsonResponse(res);
  },

  // Update collection metadata (PUT /collection/:id)
  async updateCollection(collectionId: string, payload: any): Promise<any> {
    const headers = {
      "Content-Type": "application/json",
      ...(await this.authHeaders()),
    };

    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/collection/${encodeURIComponent(collectionId)}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
      }
    );
    return await handleJsonResponse(res);
  },

  async searchCatalog(
    query: string,
    type?: string,
    opts?: { signal?: AbortSignal },
    filters?: { state?: string;[key: string]: any }
  ) {
    let url = `${CATALOG_SERVICE_URL}/items?q=${encodeURIComponent(query)}`;
    if (type) url += `&type=${encodeURIComponent(type)}`;

    // Add additional filters
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url += `&${key}=${encodeURIComponent(String(value))}`;
        }
      });
    }

    const res = await fetchWithAuth(url, { signal: opts?.signal });
    if (!res.ok) {
      console.error("Error searching catalog", await res.text());
      return null;
    }
    const data = await res.json();
    return data;
  },

  async getSongsByIds(ids: string[]): Promise<Song[]> {
    const songs: Song[] = [];
    for (let i = 0; i < ids.length; i += 1) {
      try {
        const md = await this.getSongById(ids[i]);
        songs.push(md as Song);
      } catch (e) {
        songs.push(createUnknownSong(ids[i]));
      }
    }
    return songs;
  },

  async getSongsByArtist(artistId: string): Promise<Song[]> {
    try {
      const headers = await this.authHeaders();
      // Request songs directly with filters: artist_ids, state=Publicado, limit=100
      // This avoids the N+1 problem of fetching collections then songs for each collection
      const params = new URLSearchParams({
        artist_ids: artistId,
        state: "Publicado",
        limit: "100",
      });

      const url = `${CATALOG_SERVICE_URL}/songs?${params.toString()}`;
      const res = await fetchWithAuth(url, {
        method: "GET",
        headers,
      });

      const data = await handleJsonResponse(res);

      if (data && data.items && Array.isArray(data.items)) {
        return data.items;
      } else {
        return [];
      }
    } catch (error) {
      console.error("Error fetching songs by artist:", error);
      throw error;
    }
  },

  // Helper to clear song cache (useful for dev + tests)
  clearSongCache(id?: string) {
    if (id) return this._songCache.delete(id);
    this._songCache.clear();
    return true;
  },

  async getCollectionsByArtist(
    artistId: string,
    state?: string
  ): Promise<Collection[]> {
    try {
      const collections = await catalogService.listCollectionsByArtist(
        artistId,
        state
      );

      return collections.items;
    } catch (error) {
      console.error("Error fetching albums by artist:", error);
      throw error;
    }
  },

  async getCollectionsByGenre(
    genre: string,
    page: number = 1,
    limit: number = 20
  ): Promise<any> {
    try {
      const headers = await this.authHeaders();
      const params = new URLSearchParams({
        q: "",
        type: "collection",
        genres: genre,
        state: "Publicado",
        page: page.toString(),
        limit: limit.toString(),
      });

      const url = `${CATALOG_SERVICE_URL}/items?${params.toString()}`;
      const res = await fetchWithAuth(url, {
        method: "GET",
        headers,
      });

      return await handleJsonResponse(res);
    } catch (error) {
      console.error("Error fetching collections by genre:", error);
      throw error;
    }
  },

  async getSongsByGenre(
    genre: string,
    page: number = 1,
    limit: number = 20,
    sort: string = "-popularity"  // Default: most popular first
  ): Promise<any> {
    try {
      const headers = await this.authHeaders();
      const params = new URLSearchParams({
        genres: genre,
        state: "Publicado",
        sort: sort,
        page: page.toString(),
        limit: limit.toString(),
      });

      const url = `${CATALOG_SERVICE_URL}/songs?${params.toString()}`;
      const res = await fetchWithAuth(url, {
        method: "GET",
        headers,
      });

      return await handleJsonResponse(res);
    } catch (error) {
      console.error("Error fetching songs by genre:", error);
      throw error;
    }
  },

  async setArtistPick(
    artistId: string,
    collectionId: string,
    message?: string
  ): Promise<ArtistPick> {
    const headers = await this.authHeaders();
    const response = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/artist-picks/${artistId}`,
      {
        method: "POST",
        headers: headers,
        body: JSON.stringify({
          collection_id: collectionId,
          message: message ?? "",
        }),
      }
    );
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Error al actualizar la selección del artista: ${errorText}`
      );
    }
    return {
      collection_id: collectionId,
      message: message,
    };
  },

  async getArtistPick(artistId: string): Promise<ArtistPick | null> {
    const headers = await this.authHeaders();
    const response = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/artist-picks/${artistId}`,
      {
        method: "GET",
        headers: headers,
      }
    );
    if (!response.ok) {
      return null;
    }
    const res = await response.json();
    return {
      collection_id: res.collection_id,
      message: res.message,
    };
  },

  async deleteArtistPick(artistId: string): Promise<void> {
    const response = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/artist-picks/${artistId}`,
      {
        method: "DELETE",
      }
    );
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Error al eliminar la selección del artista: ${errorText}`
      );
    }
  },

  async listNewReleasesFromArtists(artistIds: string[], page?: number, limit?: number): Promise<[NewReleasesFromArtistsResponse]> {
    var endpoint = `${CATALOG_SERVICE_URL}/collection/new-releases-from-artists?t=${Date.now()}`;
    if (page !== undefined && limit !== undefined) {
      endpoint += `&page=${page}&limit=${limit}`;
    }
    const res = await fetchWithAuth(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(artistIds),
    });
    if (!res.ok) throw new Error("Error fetching new releases from artists");
    return await res.json(); // NewReleasesFromArtistsResponse[]
  },

  async listUpcomingReleasesFromArtists(artistIds: string[], page?: number, limit?: number): Promise<[NewReleasesFromArtistsResponse]> {
    var endpoint = `${CATALOG_SERVICE_URL}/collection/upcoming-releases-from-artists?t=${Date.now()}`;
    if (page !== undefined && limit !== undefined) {
      endpoint += `&page=${page}&limit=${limit}`;
    }
    const res = await fetchWithAuth(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(artistIds),
    });
    if (!res.ok) throw new Error("Error fetching upcoming releases from artists");
    return await res.json(); // NewReleasesFromArtistsResponse[]
  },

  async suggestMetadata(prompt: string, type: string): Promise<any> {
    const headers = await this.authHeaders();
    const res = await fetchWithAuth(`${CATALOG_SERVICE_URL}/songs/suggest-metadata`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, type }),
    });
    return await handleJsonResponse(res);
  },

  async recognizeAudio(uri: string): Promise<{ title: string; artist: string; album?: string } | null> {
    const token = await getAccessToken();
    const form = new FormData();

    // @ts-ignore
    form.append("file", {
      uri: uri,
      name: "recording.m4a",
      type: "audio/m4a",
    });

    const headers: Record<string, string> = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: "application/json",
    };

    try {
      const res = await fetchWithAuth(`${CATALOG_SERVICE_URL}/recognize`, {
        method: "POST",
        headers,
        body: form as any,
      });

      if (!res.ok) {
        console.error("Recognition failed", await res.text());
        return null;
      }

      return await res.json();
    } catch (e) {
      console.error("Error recognizing audio", e);
      return null;
    }
  },

  // ... (inside catalogService object)

  async generateCover(prompt: string): Promise<string> {
    const headers = await this.authHeaders();
    const res = await fetchWithAuth(`${CATALOG_SERVICE_URL}/ai/generate-cover`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    if (!res.ok) {
      throw new Error("Failed to generate cover");
    }

    const blob = await res.blob();

    // Convert blob to base64 to write to file
    const reader = new FileReader();
    const base64Promise = new Promise<string>((resolve, reject) => {
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data:image/jpeg;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    const base64Data = await base64Promise;

    // Save to temp file using legacy FileSystem API
    if (FileSystem.cacheDirectory) {
      try {
        const filename = `cover_${Date.now()}.jpg`;
        const fileUri = `${FileSystem.cacheDirectory}${filename}`;

        await FileSystem.writeAsStringAsync(fileUri, base64Data, {
          encoding: 'base64',
        });
        console.log("Saved cover to:", fileUri);
        return fileUri;
      } catch (e) {
        console.error("Error saving file:", e);
      }
    } else {
      console.log("FileSystem.cacheDirectory is not available");
    }

    // Fallback if FileSystem is not available
    console.log("Using base64 fallback");
    return `data:image/jpeg;base64,${base64Data}`;
  },

  async getAristsSimilarByArtist(artistId: string): Promise<ArtistSimilar[]> {
    const res = await fetchWithAuth(
      `${CATALOG_SERVICE_URL}/songs/similar-artists/${artistId}`,
      {
        method: "GET",
      }
    );
    if (!res.ok) throw new Error("Error fetching similar artists");
    return await res.json(); // ArtistSimilar[]
  },

  /**
   * Fetch a song by artist ID.
   * Makes a request to fetch the first song for the given artist ID.
   * @param artistId - The ID of the artist.
   * @returns The first song found for the artist, or null if no song is found.
   */
  async getSongByArtistId(artistId: string): Promise<Song | null> {
    const headers = await this.authHeaders();
    try {
      const params = new URLSearchParams({
        artist_ids: artistId,
        limit: "1",
      });
      const url = `${CATALOG_SERVICE_URL}/songs?${params.toString()}`;

      const res = await fetchWithAuth(url, {
        method: "GET",
        headers,
      });

      const data = await handleJsonResponse(res);

      if (data && data.items && data.items.length > 0) {
        return data.items[0]; // Return the first song
      } else {
        console.warn("No song found for artist ID:", artistId);
        return null;
      }
    } catch (error) {
      console.error("Error fetching song by artist ID:", error);
      throw error;
    }
  },

  /**
   * Fetch multiple songs by artist ID.
   * Makes a request to fetch songs for the given artist ID.
   * @param artistId - The ID of the artist.
   * @param limit - The maximum number of songs to fetch (default: 2).
   * @returns An array of songs found for the artist.
   */
  async getSongsByArtistId(artistId: string, limit: number = 2): Promise<Song[]> {
    const headers = await this.authHeaders();
    try {
      const params = new URLSearchParams({
        artist_ids: artistId,
        limit: limit.toString(),
      });
      const url = `${CATALOG_SERVICE_URL}/songs?${params.toString()}`;

      const res = await fetchWithAuth(url, {
        method: "GET",
        headers,
      });

      const data = await handleJsonResponse(res);

      if (data && data.items && Array.isArray(data.items)) {
        return data.items; // Return all songs
      } else {
        console.warn("No songs found for artist ID:", artistId);
        return [];
      }
    } catch (error) {
      console.error("Error fetching songs by artist ID:", error);
      return [];
    }
  }

};

export default catalogService;
