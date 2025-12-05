import { PlaylistList, Playlist, PlaylistSong } from "@/types/playlist";
import { Song } from "@/types/song";
import fetchWithAuth from "@/utils/fetchWithAuth";
import catalogService from "./catalogService";
import { orchestratorService } from "./orchestratorService";
import { User } from "@/types/user";
import { recommendationsService } from "./recommendationsService";

type Opts = { signal?: AbortSignal };
const PLAYLISTS_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/playlists";
const METRICS_SERVICE_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics";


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

export const playlistService = {
  async searchPlaylists(query: string,
    opts?: Opts, 
    page = 1, 
    page_size = 10,
    mine = false,
    exclude_made_for_you = false)
      : Promise<PlaylistList> {
    const url = `${PLAYLISTS_BASE}/playlist/search?playlist_name=${encodeURIComponent(query)}&mine=${mine}&page=${page}&page_size=${page_size}&exclude_made_for_you=${exclude_made_for_you}`;
    const response = await fetchWithAuth(url, { signal: opts?.signal });
    if (!response.ok) {
      console.error('Error fetching playlists');
      throw new Error("Error al obtener playlists");
    }
    const data = await response.json();
    return {playlists:data.playlists || []};
    },


  async getPlaylistById(id: string): Promise<Playlist> {
      const response = await fetchWithAuth(`${PLAYLISTS_BASE}/playlist/${id}`);
      if (!response.ok) {
        throw new Error("Error al obtener playlist");
      }
      const data = await response.json();
      return data;
  },


  async createPlaylist(name: string): Promise<Playlist> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/playlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (!response.ok) {
      await formatError(response, "Error al crear playlist");
    }
    const data = await response.json();
    return data;
  },

  async deletePlaylist(playlistId: string): Promise<boolean> {
    const response = await fetchWithAuth(
      `${PLAYLISTS_BASE}/playlist/${playlistId}`,
      {
        method: "DELETE",
      }
    );

    if (response.status === 204) return true;

    await formatError(response, "Error al eliminar la playlist");
    return false;
  },

  async changeVisibility(playlistId: string): Promise<Playlist> {
    const response = await fetchWithAuth(
      `${PLAYLISTS_BASE}/playlist/visibility/${playlistId}`,
      {
        method: "PATCH",
      }
    );

    if (!response.ok) {
      await formatError(response, "Error al cambiar la visibilidad de la playlist");
    }

    const data = await response.json();
    return data;
  },

  async addSongToPlaylist(
    playlistId: string,
    songId: string,
    currentUser: User,
    isLikeSong: boolean = false,
  ): Promise<PlaylistSong> {
    const response = await fetchWithAuth(
      `${PLAYLISTS_BASE}/songs/${playlistId}/${songId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }
    );

    if (!response.ok) {
      await formatError(response,"Error al agregar la canción a la playlist");
    }

    const data = await response.json();

    try {
      let endpoint = `${METRICS_SERVICE_URL}/save-song`;

      if (isLikeSong) {
        endpoint = `${METRICS_SERVICE_URL}/like-song`
      }

      const taskPayload = {
        endpoint: endpoint,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        payload: {
          user_id: currentUser?.id,
          song_id: songId,
          region: currentUser?.country,
          playlist_id: playlistId
        },
        max_attempts: 3,
        timeout: 30,
      };

      await orchestratorService.enqueueTask(taskPayload);
      // Trigger incremental recommendations refresh (non-blocking)
      try {
        recommendationsService.refreshFromActivity({
          user_id: currentUser?.id ?? "",
          event_type: "like",
          item_id: songId,
        }).catch((e) => console.warn("refreshFromActivity failed:", e));
      } catch (e) {
        console.warn("refreshFromActivity error:", e);
      }
    } catch (error) {
      console.error("Error enqueuing task for save-song:", error);
    }

    return data;
  },

  async removeSongFromPlaylist(
    playlistId: string,
    songId: string
  ): Promise<boolean> {
    const response = await fetchWithAuth(
      `${PLAYLISTS_BASE}/songs/${playlistId}/${songId}`,
      {
        method: "DELETE",
      }
    );

    if (!response.ok) {
      await formatError(response,"Error al eliminar la canción de la playlist");
    }

    return true;
  },

  async getPlaylistSongsIds(
    playlistId: string,
    offset = 0,
    limit = 10
  ): Promise<string[]> {
    const response_playlist = await fetchWithAuth(
      `${PLAYLISTS_BASE}/songs/${playlistId}?offset=${offset}&limit=${limit}`
    );
    if (!response_playlist.ok) {
      await formatError(response_playlist,"Error al obtener las canciones de la playlist");
    }
    const ids = (await response_playlist.json()).songs_ids;
    return ids;
  },

  async getPlaylistSongs(
    playlistId: string,
    offset = 0,
    limit = 10
  ): Promise<Song[]> {
    const ids = await this.getPlaylistSongsIds(playlistId, offset, limit);
    return catalogService.getSongsByIds(ids);
  },

  async getLikedSongsPlaylistId():Promise<string>{
    const response = await fetchWithAuth(
      `${PLAYLISTS_BASE}/playlist/info-liked-songs`
    );
    if (!response.ok) {
      await formatError(response,"Error al obtener información de Tus me gusta");
    }
    const data = await response.json();
    return data.playlist_id;
  },

  async getLikedSongsByArtist(artistId: string): Promise<Song[]> {
    try {
      const likedSongs = await this.getPlaylistSongs(await this.getLikedSongsPlaylistId());
      const artistSongs = await catalogService.getSongsByArtist(artistId);
      const likedSongsByArtist = artistSongs.filter((song) =>
        likedSongs.map((song) => song.id).includes(song.id)
      );
      return likedSongsByArtist;
    } catch (error) {
      console.error("Error fetching liked songs by artist:", error);
      throw error;
    }
  },

  async uploadPhoto(playlistId: string, photoLocalUri: string): Promise<string> {
      const filename = photoLocalUri.split("/").pop()!;
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image`;

      const formData = new FormData();
      // @ts-ignore
      formData.append("photo_file_bytes", {
        uri: photoLocalUri,
        name: filename,
        type,
      });

      const response = await fetchWithAuth(
        `${PLAYLISTS_BASE}/playlist/photo_frontpage/${playlistId}`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        await formatError(response,"Error al subir la foto");
      }

      const data = await response.json();
      return data.photo_frontpage;
  },

  async editPlaylistName(playlistId: string, name: string): Promise<Playlist> {
    const response = await fetchWithAuth(
      `${PLAYLISTS_BASE}/playlist/${playlistId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }
    );

    if (!response.ok) {
      await formatError(response,"Error al editar la playlist");
    }

    const data:Playlist = await response.json();
    return data;
  },

  async reorderPlaylistSongs(
    playlistId: string,
    songsIdsBeforeChanges: string[],
    sortedSongs: Song[]
  ): Promise<boolean> {
    const updates = sortedSongs.map((song, newIndex) => {
      const oldIndex = songsIdsBeforeChanges.indexOf(song.id);
      if (oldIndex !== newIndex) {
        return {
          song_id: song.id,
          position: newIndex
        };
      }
      return null;
    }).filter((update): update is { song_id: string; position: number } => update !== null);

    if (updates.length === 0) {
      return true;
    }

    const response = await fetchWithAuth(
      `${PLAYLISTS_BASE}/songs/${playlistId}/reorder`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      }
    );

    if (!response.ok) {
      await formatError(response, "Error al reordenar las canciones");
    }

    return true;
  },

  async getMyLibraryPlaylists(skip?: number, limit?: number): Promise<string[]> {
    var endpoint = `${PLAYLISTS_BASE}/library/`;
    if (skip !== undefined && limit !== undefined) {
      endpoint += `?skip=${skip}&limit=${limit}`;
    }
    const response = await fetchWithAuth(endpoint, {
      method: "GET",
    });
    if (!response.ok) {
      await formatError(response, "Error al obtener las playlists de mi biblioteca");
    }
    const data = await response.json();
    return data || [];
  },

  async addItemToMyLibrary(itemId: string): Promise<void> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/library/${itemId}`, {
      method: "POST",
    });
    if (!response.ok) {
      await formatError(response, "Error al agregar la playlist a mi biblioteca");
    }
    return;
  },
  
  async removeItemFromMyLibrary(itemId: string): Promise<void> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/library/${itemId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      await formatError(response, "Error al eliminar la playlist de mi biblioteca");
    }
    return;
  },

  async getUserMadeForYou(): Promise<any> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/made-for-you`);
    if (!response.ok) {
      await formatError(response, "Error al obtener Made For You");
    }
    const data = await response.json();
    return data;
  },

  async getDiscoverWeeklyPlaylist(): Promise<any> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/made-for-you/discover-weekly`);
    if (!response.ok) {
      await formatError(response, "Error al obtener Discover Weekly");
    }
    const data = await response.json();
    return data;
  },

  async getDailyMixesPlaylists(): Promise<any[]> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/made-for-you/daily-mixes`);
    if (!response.ok) {
      await formatError(response, "Error al obtener Daily Mixes");
    }
    const data = await response.json();
    return data;
  },

  async getThematicPlaylists(): Promise<Playlist[]> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/thematic-playlists/`);
    if (!response.ok) {
      await formatError(response, "Error al obtener Playlists Temáticas");
    }
    const data = await response.json();
    return data.playlists || [];
  },

  async toggle_hide_thematic_playlist(playlistId: string): Promise<void> {
    const response = await fetchWithAuth(`${PLAYLISTS_BASE}/thematic-playlists/${playlistId}/toggle-hide`, {
      method: "PATCH",
    });
    if (!response.ok) {
      await formatError(response, "Error al ocultar/mostrar la playlist temática");
    }
    return;
  },
  
};