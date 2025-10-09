import { PlaylistList, Playlist } from "@/types/playlist"; // si tenés el type definido
import fetchWithAuth from "@/utils/fetchWithAuth";

type Opts = { signal?: AbortSignal };

export const playlistService = {
    async searchPlaylists(query: string, opts?: Opts, page = 1, page_size = 10, mine = false) {
        const url = `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/search?playlist_name=${encodeURIComponent(query)}&mine=${mine}&page=${page}&page_size=${page_size}`;
        const response = await fetchWithAuth(url, { signal: opts?.signal });
        if (!response.ok) {
          console.error('Error fetching playlists', await response.text());
          return null;
        }
        const data = await response.json();
        return {playlists:data.playlists || []};
    },

    async getPlaylists(page =1,page_size=10,mine=true): Promise<PlaylistList > {
        const response = await fetchWithAuth(`${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/search?mine=${mine}&page=${page}&page_size=${page_size}`);
        if (!response.ok) {
          throw new Error("Error al obtener playlists");
        }
        const data = await response.json();
        return {playlists:data.playlists || []};
    },

    async getPlaylistById(id: string): Promise<Playlist> {
        const response = await fetchWithAuth(`${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/${id}`);
        if (!response.ok) {
          throw new Error("Error al obtener playlist");
        }
        const data = await response.json();
        return data;
    },

    async createPlaylist(name: string): Promise<Playlist> {
        const response = await fetchWithAuth(`${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
        });
        if (!response.ok) {
            let errorMessage = "Error al crear playlist";
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorData.message || errorData.error || errorMessage;
                console.log("Error del servidor:", errorData);
            } catch (parseError) {
                console.log("No se pudo parsear el error del servidor:", parseError);
                errorMessage = `Error ${response.status}: ${response.statusText}`;
            }
            throw new Error(errorMessage);
        }
        const data = await response.json();
        return data;
    }

};
