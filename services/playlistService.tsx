import { PlaylistList } from "@/types/playlist"; // si tenés el type definido
import fetchWithAuth from "@/utils/fetchWithAuth";

export const playlistService = {
    //  funciones para obtener, crear, actualizar playlists
    async getPlaylists(): Promise<PlaylistList > {
        const response = await fetchWithAuth(`${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/mine`);
        if (!response.ok) {
          throw new Error("Error al obtener playlists");
        }
        const data = await response.json();
        return {playlists:data.playlists || []};
    }


};
