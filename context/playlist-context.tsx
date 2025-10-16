import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { playlistService } from "@/services/playlistService";
import { Playlist, PlaylistList } from "@/types/playlist";

type PlaylistsContextType = {
  playlists: Playlist[];
  likedSongsPlaylistId: string | null;
  likedSongs: Set<String>;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;

  fetchPlaylists: (reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  addPlaylist: (playlist: Playlist) => void;
  removePlaylist: (playlistId: string) => void;
  updatePlaylist: (playlist: Playlist) => void;
  refresh: () => Promise<void>;
  addLikedSong: (songId: string) => void;
  removeLikedSong: (songId: string) => void;
  isLikedSong: (songId: string) => boolean;
  refreshLikedSongs: () => Promise<void>;
  reset: () => void;
};

const PlaylistsContext = createContext<PlaylistsContextType | null>(null);

export const PlaylistsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedSongsPlaylistId, setLikedSongsPlaylistId] = useState<string | null >(null);
  const [likedSongs, setLikedSongs] = useState<Set<String>>(new Set());
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 10;

  const fetchLikedSongsPlaylistInfo = async () => {
    try {
      const likedPlaylistId = await playlistService.getLikedSongsPlaylistId();
      const likedSongsIds = await playlistService.getPlaylistSongsIds(likedPlaylistId);
      setLikedSongsPlaylistId(likedPlaylistId);
      setLikedSongs(new Set(likedSongsIds));
    } catch (error) {
      console.error(error);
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

        const data :PlaylistList= await playlistService.searchPlaylists(
          "",
          undefined,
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
    await fetchLikedSongsPlaylistInfo();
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

  useEffect(() => {
    const initializeData = async () => {
      await fetchPlaylists(true);
      await fetchLikedSongsPlaylistInfo();
    };

    initializeData();
  }, []);

  const refreshLikedSongs = async () => {
    await fetchLikedSongsPlaylistInfo();
  };

  const addLikedSong = async (songId: string) => {
    if (!likedSongsPlaylistId) return;
    // dejo que el error se propague para que el catch muestre un toast donde se use
    await playlistService.addSongToPlaylist(likedSongsPlaylistId, songId);
    setLikedSongs((prev) => new Set([...prev, songId]));
  };

  const removeLikedSong = (songId: string) => {
    if (!likedSongsPlaylistId) return;
    // dejo que el error se propague para que el catch muestre un toast donde se use
    playlistService.removeSongFromPlaylist(likedSongsPlaylistId, songId);
    setLikedSongs((prev) => new Set([...prev].filter((id) => id !== songId)));
  };

  const isLikedSong = (songId: string) => likedSongs.has(songId);

  const reset = () => {
    setPlaylists([]);
    setLikedSongsPlaylistId(null);
    setLikedSongs(new Set());
    setPage(1);
    setHasMore(true);
    setLoading(false);
    setLoadingMore(false);
  };

  return (
    <PlaylistsContext.Provider
      value={{
        playlists,
        loading,
        loadingMore,
        hasMore,
        likedSongsPlaylistId,
        likedSongs,
        fetchPlaylists,
        loadMore,
        addPlaylist,
        removePlaylist,
        updatePlaylist,
        refresh,
        addLikedSong,
        removeLikedSong,
        isLikedSong,
        refreshLikedSongs,
        reset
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
