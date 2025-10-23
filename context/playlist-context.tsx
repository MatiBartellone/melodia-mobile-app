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
  manualAdd: boolean;
  setManualAdd: (manualAdd: boolean) => void;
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

  const [manualAdd, setManualAdd] = useState(false);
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
      if (loadingMore || loading) return;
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
        const playlistsPage :Playlist[]= (await playlistService.searchPlaylists(
          "",
          undefined,
          reset ? 1 : page,
          PAGE_SIZE,
          true
        )).playlists;  

        if (reset) {
          console.log("Fetching playlists - Reset requested, loading first page");
          console.log("Initial playlist data received:", playlistsPage);
          setPlaylists(playlistsPage);
        } else {
          console.log("Appending new page of playlists to existing list");
          setPlaylists((prev) => [...prev, ...playlistsPage]);
        }

        if (playlistsPage.length < PAGE_SIZE) {
          console.log(`Received ${playlistsPage.length} playlists
             (less than page size of ${PAGE_SIZE}), assuming no more pages available`);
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
    if (loadingMore || !hasMore ) return;
    console.log(`Loading more playlists - Current page: ${page}`);
    console.log("Current playlists before loading more:", playlists.map((p) => p.name));
    console.log("Fetching next page of playlists...");
    await fetchPlaylists(false);
    console.log("New playlists after loading more:", playlists.map((p) => p.name));
  }, [fetchPlaylists, loadingMore, hasMore]);

  const cleanDuplicatedPlaylists = () => {
    setPlaylists(prev => {
      const seen = new Set<string>();
      return prev.filter((p) => {
        if (seen.has(p.id)) {
          console.log("playlist " + p.id + " duplicada, no se agregará");
          return false;
        }
        seen.add(p.id);
        return true;
      });
    });
  };

  const refresh = useCallback(async () => {
    if (loading || loadingMore) return;

    console.log("\n--- Refreshing playlists ---");
    console.log("Current playlists before refresh:", playlists.map((p) => p.name));

    cleanDuplicatedPlaylists();
    console.log("Playlists after deduplication (in case of error at refreshing and loading more):", playlists.map((p) => p.name));
    console.log(`Total playlists after cleanup: ${playlists.length}`);

    await fetchPlaylists(true);
    console.log("Playlists after refresh:", playlists.map((p) => p.name));

    await fetchLikedSongsPlaylistInfo();
  }, [fetchPlaylists, loading, loadingMore, cleanDuplicatedPlaylists]);



  const addPlaylist = (playlist: Playlist) => {
    setManualAdd(true);
    console.log(`Adding playlist to state - ID: ${playlist.id}, Name: ${playlist.name}`);
    setPlaylists((prev) => {
      if (prev.some((p) => p.id === playlist.id)) {
        console.warn(`Playlist already exists in state - ID: ${playlist.id}`);
        return prev;
      }
      console.log(`Successfully added playlist - ID: ${playlist.id}, Name: ${playlist.name}`);
      return [playlist, ...prev];
    });
  };

  const removePlaylist = (playlistId: string) => {
    console.log(`Attempting to remove playlist - ID: ${playlistId}`);
    setPlaylists((prev) => {
      const playlistToRemove = prev.find(p => p.id === playlistId);
      if (!playlistToRemove) {
        console.warn(`Playlist not found - ID: ${playlistId}`);
        return prev;
      }
      console.log(`Successfully removed playlist - ID: ${playlistId}, Name: ${playlistToRemove.name}`);
      return prev.filter((p) => p.id !== playlistId);
    });
  };

  const updatePlaylist = (updated: Playlist) => {
    console.log(`Updating playlist in state - ID: ${updated.id}, Name: ${updated.name}`);
    setPlaylists((prev) => {
      if (!prev.some((p) => p.id === updated.id)) {
        console.warn(`Playlist not found - ID: ${updated.id}`);
        return prev;
      }
      console.log(`Successfully updated playlist - ID: ${updated.id}, Name: ${updated.name}`);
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
    console.log("Refreshing liked songs")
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
    setManualAdd(false);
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
        manualAdd,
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
        setManualAdd,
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
