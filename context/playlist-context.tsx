import React, {
  createContext,
  useContext,
  useState,
  useRef,
} from "react";
import { Animated } from "react-native";
import { playlistService } from "@/services/playlistService";
import { Playlist } from "@/types/playlist";
import { Song } from "@/types/song";
import SimpleToast from "@/components/toasts/SimpleToast";
import { usePaginatedPlaylists } from "@/components/playlist/usePaginatedPlaylist";
import { User } from "@/types/user";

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
  addLikedSong: (songId: string, user: User) => Promise<boolean>;
  removeLikedSong: (songId: string) => void;
  isLikedSong: (songId: string) => boolean;
  refreshLikedSongs: () => Promise<void>;
  reset: () => void;
  likedSongPressed: (user: User, songId?: string, Song?: Song | undefined, visitorDislike?: () => void, visitorLike?: () => void) => void;
  showToast: (message: string, type: "error" | "success") => void;
};

const PlaylistsContext = createContext<PlaylistsContextType | null>(null);

export const PlaylistsProvider = ({
  children,
  excludeMadeForYou = false,
}: {
  children: React.ReactNode;
  excludeMadeForYou?: boolean;
}) => {
  const paginatedPlaylists = usePaginatedPlaylists(20, excludeMadeForYou);
  const [likedSongsPlaylistId, setLikedSongsPlaylistId] = useState<string | null >(null);
  const [likedSongs, setLikedSongs] = useState<Set<String>>(new Set());
  const [toast, setToast] = useState({ visible: false, message: "", type: "success" });
  const toastOpacity = useRef(new Animated.Value(0)).current;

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


  const refreshLikedSongs = async () => {
    await fetchLikedSongsPlaylistInfo();
  };

  const addLikedSong = async (songId: string, user: User) : Promise<boolean> => {
    if (!likedSongsPlaylistId) return false;
    try {
      await playlistService.addSongToPlaylist(likedSongsPlaylistId, songId, user, true);
    } catch (error) {
      return false;
    }
    if (!likedSongs.has(songId)) {
      setLikedSongs((prev) => new Set([...prev, songId]));
    }
    return true;
  };

  const removeLikedSong = (songId: string) => {
    if (!likedSongsPlaylistId) return;
    playlistService.removeSongFromPlaylist(likedSongsPlaylistId, songId);
    if (likedSongs.has(songId)) {
      setLikedSongs((prev) => new Set([...prev].filter((id) => id !== songId)));
    }
  };

  const isLikedSong = (songId: string) => likedSongs.has(songId);


  const likedSongPressed = (user: User, songId?: string, Song?: Song, visitorDislike?:() => void ,visitorLike?:() => void ) => {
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
        addLikedSong(songId, user);
        showToast(`Canción ${name} agregada a Tus me gusta`, "success");
        visitorLike?.();
      }
      paginatedPlaylists.fetchPlaylists(true);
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
    setLikedSongsPlaylistId(null);
    setLikedSongs(new Set());
    paginatedPlaylists.reset();
  };

  return (
    <PlaylistsContext.Provider
      value={{
        likedSongsPlaylistId,
        likedSongs,
        playlists:paginatedPlaylists.playlists,
        fetchPlaylists:paginatedPlaylists.fetchPlaylists,
        loadMore:paginatedPlaylists.loadMore,
        addPlaylist:paginatedPlaylists.addPlaylist,
        removePlaylist:paginatedPlaylists.removePlaylist,
        updatePlaylist:paginatedPlaylists.updatePlaylist,
        refresh:paginatedPlaylists.refresh,
        loading:paginatedPlaylists.loading,
        loadingMore:paginatedPlaylists.loadingMore,
        hasMore:paginatedPlaylists.hasMore,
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
