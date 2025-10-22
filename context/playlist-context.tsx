import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { Animated } from "react-native";
import { playlistService } from "@/services/playlistService";
import { Playlist, PlaylistList } from "@/types/playlist";
import { Song } from "@/types/song";
import SimpleToast from "@/components/toasts/SimpleToast";
// import { usePlaylistDetail } from "@/components/playlist/playlistDetail/usePlaylistDetail";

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
  likedSongPressed: (songId: string, Song?: Song | undefined, visitorDislike?: () => void, visitorLike?: () => void) => void;
  showToast: (message: string, type: "error" | "success") => void;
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
  const [toast, setToast] = useState({ visible: false, message: "", type: "success" });
  const toastOpacity = useRef(new Animated.Value(0)).current;

  const PAGE_SIZE = 10;

  const fetchLikedSongsPlaylistInfo = async () => {
    try {
      const likedPlaylistId = await playlistService.getLikedSongsPlaylistId();
      const likedSongsIds = await playlistService.getPlaylistSongsIds(likedPlaylistId);
      setLikedSongsPlaylistId(likedPlaylistId);
      setLikedSongs(new Set(likedSongsIds));
    } catch (error) {
      console.error("error al actualizar la lista de canciones favoritas: ",error);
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
        console.log("Error fetching playlists:", error);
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
    setPlaylists((prev) => {
      if (prev.some((p) => p.id === playlist.id)) {
        return prev;
      }
      return [playlist, ...prev];
    });
  };

  const removePlaylist = (playlistId: string) => {
    setPlaylists((prev) => {
      if (!prev.some((p) => p.id === playlistId)) {
        return prev;
      }
      return prev.filter((p) => p.id !== playlistId);
    });
  };

  const updatePlaylist = (updated: Playlist) => {
    setPlaylists((prev) => {
      if (!prev.some((p) => p.id === updated.id)) {
        return prev;
      }
      return prev.map((p) => (p.id === updated.id ? updated : p));
    });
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
    await playlistService.addSongToPlaylist(likedSongsPlaylistId, songId);
    if (!likedSongs.has(songId)) {
      setLikedSongs((prev) => new Set([...prev, songId]));
    }
  };

  const removeLikedSong = (songId: string) => {
    if (!likedSongsPlaylistId) return;
    playlistService.removeSongFromPlaylist(likedSongsPlaylistId, songId);
    if (likedSongs.has(songId)) {
      setLikedSongs((prev) => new Set([...prev].filter((id) => id !== songId)));
    }
  };

  const isLikedSong = (songId: string) => likedSongs.has(songId);


  const likedSongPressed = (songId?: string, Song?: Song, visitorDislike?:() => void ,visitorLike?:() => void ) => {
    if (!likedSongsPlaylistId) return;

    if (Song) songId = Song.id;
    if (!songId) return;
    const name = Song?.title || "";

    try {
      if (isLikedSong(songId)) {
        removeLikedSong(songId);

        showToast(`Canción ${name} eliminada de Tus me gusta`, "success");
        visitorDislike?.();
      } else {
        addLikedSong(songId);
        showToast(`Canción ${name} agregada a Tus me gusta`, "success");
        visitorLike?.();
      }
      fetchPlaylists(true);
    } catch (error) {
      showToast(`Error al agregar la canción ${name} a Tus me gusta`, "error");
    }
  };

  const showToast = (message: string, type: "error" | "success") => {
    setToast({ visible: true, message, type });
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 140,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }).start(() => setToast({ visible: false, message: "", type: "error" }));
    }, 2500);
  };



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
        reset,
        likedSongPressed,
        showToast,
      }}
    >
      {children}
      <Animated.View style={{ opacity: toastOpacity }}>
        <SimpleToast visible={toast.visible} message={toast.message} bottom={120} />
      </Animated.View>
    </PlaylistsContext.Provider>
  );
};

export const usePlaylists = () => {
  const context = useContext(PlaylistsContext);
  if (!context)
    throw new Error("usePlaylists debe usarse dentro de un PlaylistsProvider");
  return context;
};
