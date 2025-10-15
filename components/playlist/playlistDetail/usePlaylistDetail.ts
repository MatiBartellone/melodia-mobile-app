import { useEffect, useState, useRef } from "react";
import { Animated, Alert } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { playlistService } from "@/services/playlistService";
import { catalogService } from "@/services/catalogService";
import { usePlaylists } from "@/context/playlist-context";
import { Playlist } from "@/types/playlist";
import { useSlideSearch } from "@/components/playlist/playlistDetail/SlideSearch";
import { SearchItem } from "@/features/search";
import { Song } from "@/types/song";
import { PublicUser } from "@/types/user";
import  usersService  from "@/services/usersService";

export function usePlaylistDetail() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const router = useRouter();
  const { removePlaylist, updatePlaylist } = usePlaylists();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "error" | "success";
  }>({ visible: false, message: "", type: "error" });
  
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const [slidePanelVisible, setSlidePanelVisible] = useState(false);
  const [showSearchView, setShowSearchView] = useState(false);
  const { query, setQuery, results, loadingSearch, errorSearch } =
    useSlideSearch(300);
  const [showOptions, setShowOptions] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [ownerUser, setOwnerUser] = useState<PublicUser|null>(null);
  const { likeSong, unlikeSong, isSongLiked, refreshLikedSongs } =
    usePlaylists();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await playlistService.getPlaylistById(playlistId);
        const songIdsResponse = await playlistService.getPlaylistSongs(
          playlistId
        );
        const ownerUserResponse = await usersService.getPublicUser(data.owner_id);
        setOwnerUser(ownerUserResponse);
        setPlaylist(data);
        setSongs(songIdsResponse);
      } catch (error: any) {
        showToast(error.message || "Error al cargar playlist", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [playlistId]);

  const showToast = (message: string, type: "error" | "success") => {
    setToast({ visible: true, message, type });
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setTimeout(() => {
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setToast({ visible: false, message: "", type: "error" }));
    }, 3000);
  };

  const handleDelete = () => {
    Alert.alert("Eliminar playlist", "¿Estás segura?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await playlistService.deletePlaylist(playlistId);
            removePlaylist(playlistId);
            router.back();
          } catch (error: any) {
            showToast(error.message || "Error al eliminar playlist", "error");
          }
        },
      },
    ]);
  };

  const handleTogglePrivacy = async () => {
    if (!playlist) return;
    try {
      await playlistService.changeVisibility(playlistId);
      const updated = { ...playlist, public: !playlist.public };
      setPlaylist(updated);
      updatePlaylist(updated);
    } catch (error: any) {
      showToast(error.message || "Error al cambiar privacidad", "error");
    }
  };

  const handleAddSong = () => setSlidePanelVisible(true);

  const handleResultPress = async (item: SearchItem) => {
    if (item.type !== "song" || !playlist) return;
    try {
      const addedSongId = await playlistService.addSongToPlaylist(
        playlist.id,
        item.id
      );
      const addedSong = await catalogService.getSongsByIds([
        addedSongId.song_id,
      ]);
      setSongs((prev) => [...prev, addedSong[0]]);
      const updatedPlaylist = {
        ...playlist,
        cant_songs: playlist.cant_songs + 1,
      };
      setPlaylist(updatedPlaylist);
      updatePlaylist(updatedPlaylist);
      showToast(`Canción "${item.title}" agregada`, "success");
    } catch (error: any) {
      showToast(error.message || "Error al agregar canción", "error");
    }
  };

  const handleSongOptionsPress = (song: Song) => {
    setSelectedSong(song);
    setShowOptions(true);
  };

  const handleSongsOptionsClose = () => {
    setShowOptions(false);
    setSelectedSong(null);
  };

  const handleFavoritePress = async () => {
    if (!selectedSong) return;

    try {
      if (isSongLiked(selectedSong.id)) {
        await unlikeSong(selectedSong.id);
        showToast(
          `Canción "${selectedSong.title}" eliminada de Tus me gusta`,
          "success"
        );
      } else {
        await likeSong(selectedSong.id);
        showToast(
          `Canción "${selectedSong.title}" agregada a Tus me gusta`,
          "success"
        );
      }

      // Forzar la actualización del estado global.
      await refreshLikedSongs();
    } catch (error: any) {
      showToast(
        error.message || "Error al actualizar el estado de Me gusta",
        "error"
      );
    }
  };

const handleTrashPress = async () => {
    if (!selectedSong || !playlist) return;
    try {
      await playlistService.removeSongFromPlaylist(playlist.id, selectedSong.id);
      const updatedPlaylist = { ...playlist, cant_songs: playlist.cant_songs - 1 };
      setPlaylist(updatedPlaylist);
      updatePlaylist(updatedPlaylist);
      setSongs(prev => prev.filter(song => song.id !== selectedSong.id));
      handleSongsOptionsClose();
      showToast(`Canción "${selectedSong?.title}" eliminada`, "success");
    } catch (error: any) {
      showToast(error.message || "Error al eliminar canción", "error");
    }
    
  };
  const handleReproducePlaylist = () => {
    if (!playlist) return;
    showToast(`Reproducir "${playlist.name}" aún no implementado`, "error");
  };

  return {
    playlist,
    songs,
    loading,
    toast,
    toastOpacity,
    visible: slidePanelVisible,
    setSlidePanelVisible,
    showSearchView,
    setShowSearchView,
    query,
    setQuery,
    results,
    loadingSearch,
    errorSearch,
    showToast,
    handleDelete,
    handleTogglePrivacy,
    handleAddSong,
    handleResultPress,
    showOptions,
    selectedSong,
    handleSongsOptionsClose,
    handleFavoritePress,
    handleTrashPress,
    handleSongOptionsPress,
    handleReproducePlaylist,
    ownerUser,
  };
}
