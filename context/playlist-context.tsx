import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";

type PlaylistsContextType = {
  playlists: Playlist[];
  likedSongs: Set<string>; // Agregar canciones "Me gusta"
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  fetchPlaylists: (reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  addPlaylist: (playlist: Playlist) => void;
  removePlaylist: (playlistId: string) => void;
  updatePlaylist: (playlist: Playlist) => void;
  refresh: () => Promise<void>;
  // Funciones para "Me gusta"
  likeSong: (songId: string) => Promise<void>;
  unlikeSong: (songId: string) => Promise<void>;
  isSongLiked: (songId: string) => boolean;
  refreshLikedSongs: () => Promise<void>;
};

const PlaylistsContext = createContext<PlaylistsContextType | null>(null);

export const PlaylistsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedSongs, setLikedSongs] = useState<Set<string>>(new Set()); // Estado para canciones "Me gusta"
  const [likingInProgress, setLikingInProgress] = useState<Set<string>>(
    new Set()
  ); // Nuevo estado
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const PAGE_SIZE = 10;

  // Función para obtener canciones "Me gusta" del servidor
  const fetchLikedSongs = async () => {
    try {
      console.log("Fetching liked songs from server...");
      const likedSongIds = await playlistService.getLikedSongs();
      console.log("Liked songs from server:", likedSongIds);
      setLikedSongs(new Set(likedSongIds.map((id: any) => String(id))));
    } catch (error) {
      console.error("Error fetching liked songs:", error);
    }
  };

  const fetchPlaylists = useCallback(
    async (reset = false) => {
      try {
        if (reset) {
          setLoading(true);
          setHasMore(true);
          setPage(1);
        } else if (page > 1) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }

        const data = await playlistService.getPlaylists(
          reset ? 1 : page,
          PAGE_SIZE,
          true
        );

        if (reset) {
          setPlaylists(data.playlists);
        } else {
          setPlaylists((prev) => [...prev, ...data.playlists]);
        }

        if (data.playlists.length < PAGE_SIZE) {
          setHasMore(false);
        } else {
          setHasMore(true);
        }

        if (reset) setPage(1);
        else setPage((prev) => prev + 1);
      } catch (error) {
        console.error("Error fetching playlists:", error);
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [page]
  );

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    await fetchPlaylists(false);
  }, [fetchPlaylists, loadingMore, hasMore]);

  const refresh = async () => {
    await fetchPlaylists(true);
    await fetchLikedSongs();
  };

  const addPlaylist = (playlist: Playlist) => {
    setPlaylists((prev) => [playlist, ...prev]);
  };

  const removePlaylist = (playlistId: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
  };

  const updatePlaylist = (updated: Playlist) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };

  // Funciones para "Me gusta"
  const isSongLiked = (songId: string) => {
    return likedSongs.has(songId);
  };

  const likeSong = async (songId: string) => {
    // Prevenir múltiples llamadas simultáneas
    if (likingInProgress.has(songId)) {
      console.warn(`Like operation already in progress for song ${songId}`);
      return;
    }

    // Verificar si ya está en "Me gusta"
    if (likedSongs.has(songId)) {
      console.warn(`Song ${songId} is already liked, skipping request`);
      return;
    }

    try {
      setLikingInProgress((prev) => new Set(prev).add(songId));

      // Usar el servicio en lugar de duplicar la lógica HTTP
      await playlistService.likeSong(songId);

      // Actualizar el estado local solo si la llamada al servicio fue exitosa
      setLikedSongs((prev) => new Set(prev).add(songId));
    } catch (error) {
      console.error("Error liking song:", error);
      throw error;
    } finally {
      setLikingInProgress((prev) => {
        const updated = new Set(prev);
        updated.delete(songId);
        return updated;
      });
    }
  };

  const unlikeSong = async (songId: string) => {
    // Prevenir múltiples llamadas simultáneas
    if (likingInProgress.has(songId)) {
      console.warn(`Unlike operation already in progress for song ${songId}`);
      return;
    }

    // Verificar si NO está en "Me gusta"
    if (!likedSongs.has(songId)) {
      console.warn(`Song ${songId} is not liked`);
      return;
    }

    try {
      setLikingInProgress((prev) => new Set(prev).add(songId));

      // Usar el servicio (ya lo estás haciendo correctamente)
      await playlistService.unlikeSong(songId);

      // Actualizar el estado local solo si la llamada al servicio fue exitosa
      setLikedSongs((prev) => {
        const updated = new Set(prev);
        updated.delete(songId);
        return updated;
      });
    } catch (error) {
      console.error("Error unliking song:", error);
      throw error;
    } finally {
      setLikingInProgress((prev) => {
        const updated = new Set(prev);
        updated.delete(songId);
        return updated;
      });
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      await fetchPlaylists(true);
      await fetchLikedSongs(); // Cargar canciones "Me gusta" al inicializar
    };

    initializeData();
  }, []);

  const refreshLikedSongs = fetchLikedSongs;

  return (
    <PlaylistsContext.Provider
      value={{
        playlists,
        likedSongs,
        loading,
        loadingMore,
        hasMore,
        fetchPlaylists,
        loadMore,
        addPlaylist,
        removePlaylist,
        updatePlaylist,
        refresh,
        likeSong,
        unlikeSong,
        isSongLiked,
        refreshLikedSongs,
      }}
    >
      {children}
    </PlaylistsContext.Provider>
  );
};

export const usePlaylists = () => {
  const context = useContext(PlaylistsContext);
  if (!context)
    throw new Error("usePlaylists debe usarse dentro de un PlaylistsProvider");
  return context;
};
