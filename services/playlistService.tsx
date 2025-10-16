import { PlaylistList, Playlist, PlaylistSong } from "@/types/playlist";
import { Song } from "@/types/song";
import fetchWithAuth from "@/utils/fetchWithAuth";
import catalogService from "./catalogService";

type Opts = { signal?: AbortSignal };

export const playlistService = {
  async searchPlaylists(
    query: string,
    opts?: Opts,
    page = 1,
    page_size = 10,
    mine = false
  ) {
    const url = `${
      process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL
    }/playlist/search?playlist_name=${encodeURIComponent(
      query
    )}&mine=${mine}&page=${page}&page_size=${page_size}`;
    const response = await fetchWithAuth(url, { signal: opts?.signal });
    if (!response.ok) {
      console.error("Error fetching playlists", await response.text());
      return null;
    }
    const data = await response.json();
    return { playlists: data.playlists || [] };
  },

  // TODO reconciliar con lo que hizo fran arriba
  async getPlaylists(
    page = 1,
    page_size = 10,
    mine = true
  ): Promise<PlaylistList> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/search?mine=${mine}&page=${page}&page_size=${page_size}`
    );
    if (!response.ok) {
      throw new Error("Error al obtener playlists");
    }
    const data = await response.json();
    return { playlists: data.playlists || [] };
  },

  async getPlaylistById(id: string): Promise<Playlist> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/${id}`
    );
    if (!response.ok) {
      throw new Error("Error al obtener playlist");
    }
    const data = await response.json();
    return data;
  },

  async createPlaylist(name: string): Promise<Playlist> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }
    );
    if (!response.ok) {
      let errorMessage = "Error al crear playlist";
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
    }
    const data = await response.json();
    return data;
  },

  async deletePlaylist(playlistId: string): Promise<boolean> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/${playlistId}`,
      {
        method: "DELETE",
      }
    );

    if (response.status === 204) return true;

    let errorMessage = "Error al eliminar la playlist";
    try {
      const errorData = await response.json().catch(() => ({}));
      errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorMessage;
    } catch (e) {
      throw new Error(errorMessage);
    }
    throw new Error(errorMessage);
  },

  async changeVisibility(playlistId: string): Promise<Playlist> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/playlist/visibility/${playlistId}`,
      {
        method: "PATCH",
      }
    );

    if (response.ok) {
      return await response.json();
    }

    let errorMessage = "Error al cambiar la visibilidad de la playlist";
    try {
      const errorData = await response.json().catch(() => ({}));
      errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorMessage;
    } catch (e) {
      throw new Error(errorMessage);
    }
    throw new Error(errorMessage);
  },

  async addSongToPlaylist(
    playlistId: string,
    songId: string
  ): Promise<PlaylistSong> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/songs/${playlistId}/${songId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }
    );
    if (response.ok) {
      const data = await response.json();
      return data;
    }

    let errorMessage = "Error al agregar la canción a la playlist";
    try {
      const errorData = await response.json().catch(() => ({}));
      errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorMessage;
    } catch (e) {
      console.error("Error al procesar la respuesta del servidor:", e);
    }
    throw new Error(errorMessage);
  },

  async removeSongFromPlaylist(
    playlistId: string,
    songId: string
  ): Promise<boolean> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/songs/${playlistId}/${songId}`,
      {
        method: "DELETE",
      }
    );

    if (response.ok) return true;

    let errorMessage = "Error al eliminar la canción de la playlist";
    try {
      const errorData = await response.json().catch(() => ({}));
      errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorMessage;
    } catch (e) {
      console.error("Error al procesar la respuesta del servidor:", e);
    }
    throw new Error(errorMessage);
  },

  async getPlaylistSongs(
    playlistId: string,
    page = 1,
    page_size = 10
  ): Promise<Song[]> {
    const response_playlist = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/songs/${playlistId}?page=${page}&page_size=${page_size}`
    );
    if (response_playlist.ok) {
      const ids = (await response_playlist.json()).songs_ids;
      return catalogService.getSongsByIds(ids);
    }
    let errorMessage = "Error al obtener las canciones de la playlist";
    try {
      const errorData = await response_playlist.json().catch(() => ({}));
      errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorMessage;
    } catch (e) {
      console.error("Error al procesar la respuesta del servidor:", e);
    }
    throw new Error(errorMessage);
  },

  async getLikedSongs(): Promise<String[]> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/liked-songs/songs`
    );
    if (!response.ok) {
      let errorMessage = "Error al obtener la playlist de liked songs";
      try {
        const errorData = await response.json();
        errorMessage =
          errorData.detail ||
          errorData.message ||
          errorData.error ||
          errorMessage;
      } catch (e) {
        console.error("Error al procesar la respuesta del servidor:", e);
      }
      throw new Error(errorMessage);
    }
    const data = await response.json();
    return data.songs_ids || [];
  },

  async getLikedSongsByArtist(artistId: string): Promise<Song[]> {
    try {
      const likedSongIds = await playlistService.getLikedSongs();
      const artistSongs = await catalogService.getSongsByArtist(artistId);

      const likedSongsByArtist = artistSongs.filter((song) =>
        likedSongIds.includes(song.id)
      );

      return likedSongsByArtist;
    } catch (error) {
      console.error("Error fetching liked songs by artist:", error);
      throw error;
    }
  },

  async isSongLiked(songId: string): Promise<boolean> {
    const likedSongIds = await playlistService.getLikedSongs();
    console.log("Liked Song IDs:", likedSongIds);
    const isLiked = likedSongIds.includes(songId); // <-- comparar string con string
    console.log(`Song ID: ${songId}, Is Liked: ${isLiked}`);
    return isLiked;
  },

  async likeSong(songId: string): Promise<boolean> {
    const url = `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/liked-songs/songs/${songId}`;
    console.log("URL:", url); // Verifica la URL
    const response = await fetchWithAuth(url, {
      method: "POST",
    });

    // Registra la respuesta completa
    const textResponse = await response.text();
    console.log("Raw Response:", textResponse);

    if (response.ok) return true;

    let errorMessage = "Error al likear la canción";
    try {
      const errorData = JSON.parse(textResponse); // Intenta analizar el JSON
      errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorMessage;
    } catch (e) {
      console.error("Error al procesar la respuesta del servidor:", e);
    }
    throw new Error(errorMessage);
  },

  async unlikeSong(songId: string): Promise<boolean> {
    const response = await fetchWithAuth(
      `${process.env.EXPO_PUBLIC_PLAYLIST_SERVICE_URL}/liked-songs/songs/${songId}`,
      {
        method: "DELETE",
      }
    );
    if (response.ok) return true;

    let errorMessage = "Error al eliminar el like de la canción";
    try {
      const errorData = await response.json();
      errorMessage =
        errorData.detail ||
        errorData.message ||
        errorData.error ||
        errorMessage;
    } catch (e) {
      console.error("Error al procesar la respuesta del servidor:", e);
    }
    throw new Error(errorMessage);
  },
};
