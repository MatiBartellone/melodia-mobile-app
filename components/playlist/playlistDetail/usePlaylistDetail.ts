import { useEffect, useState } from "react";
import { Alert, Share } from "react-native";
import { useRouter } from "expo-router";
import { playlistService } from "@/services/playlistService";
import { useLibraryContext } from "@/context/library-context";
import { catalogService } from "@/services/catalogService";
import { usePlaylists } from "@/context/playlist-context";
import { Playlist } from "@/types/playlist";
import { useSlideSearch } from "@/components/playlist/playlistDetail/SlideSearch";
import { SearchItem } from "@/features/search";
import { Song } from "@/types/song";
import { PublicUser } from "@/types/user";
import usersService from "@/services/usersService";
import * as Clipboard from "expo-clipboard";
import { useUser } from "@/context/user-context";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import {
  handlePlayPauseForQueue,
  handleToggleShuffle,
  updateQueueToOriginalOrder,
} from "@/utils/playback-helpers";
import { usePaginatedPlaylistSongs } from "./usePaginatedPlaylistSongs";
import { isSongBlocked } from "@/utils/songValidation";
import { orchestratorService } from "@/services/orchestratorService";
import notificationsService from "@/services/notificationsService";
import { useRecommendations } from "./useRecommendations";

const METRICS_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + '/metrics';

export function usePlaylistDetail(playlistId: string) {
  const MELODIA_WEB_URL = process.env.EXPO_PUBLIC_MELODIA_WEB_URL  || "https://melodia-is2.vercel.app";
  const MELODIA_PLAYLIST_REDIRECTION_WEB_URL = MELODIA_WEB_URL + "/open/playlist/";
  const router = useRouter();
  const { removePlaylist, updatePlaylist, likedSongsPlaylistId, addLikedSong, removeLikedSong } = 
    usePlaylists();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [slidePanelVisible, setSlidePanelVisible] = useState(false);
  const [showSearchView, setShowSearchView] = useState(false);
  const [showEditPlaylistData, setShowEditPlaylistData] = useState(false);
  const { query, setQuery, results, loadingSearch, errorSearch } =
    useSlideSearch(300);
  const [showOptions, setShowOptions] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [ownerUser, setOwnerUser] = useState<PublicUser | null>(null);
  const { likedSongPressed, showToast } = usePlaylists();
  const { user } = useUser();
  const player = usePlayerManager();
  const [isShuffleActive, setIsShuffleActive] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSource, setCurrentSource] = useState<string | null>(null);
  const [currentSongId, setCurrentSongId] = useState<string | null>(null);
  const {
    songs,
    loading: loadingSongs,
    loadingMore: loadingMorePlaylistSongs,
    fetchPlaylistSongs,
    loadMore:loadMorePlaylistSongs,
    refresh:refreshPlaylistSongs,
    addSong,
    removeSong,
    reset:resetPlaylistSongs
  } = usePaginatedPlaylistSongs(playlistId);
  const [showSharePanel, setShowSharePanel] = useState(false);
  const { isInLibrary, addToLibrary, removeFromLibrary } = useLibraryContext();
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const inLibrary = isInLibrary(playlistId);

  useEffect(() => {
    const updatePlayerState = () => {
      const state = player.getState?.();
      setIsPlaying(state?.isPlaying || false);
      setCurrentSource(state?.currentSource || null);
      setCurrentSongId(state?.currentSongId || null);
    };

    const removeListener = player.addStateChangeListener?.(updatePlayerState);
    updatePlayerState();
    
    return () => {
      removeListener?.();
    };
  }, [player]);

  useEffect(() => {
    if (!playlistId) {
      setLoading(false);
      return;
    }
    const fetchData = async () => {
      try {
        const data = await playlistService.getPlaylistById(playlistId);
        fetchPlaylistSongs();
        const ownerUserResponse = await usersService.fetchUserById(
          data.owner_id
        );
        setOwnerUser(ownerUserResponse);
        setPlaylist(data);
      } catch (error: any) {
        showToast(
          error.message || "Error al cargar el detalle de la playlist",
          "error"
        );
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [playlistId]);

  const refreshPlaylistMetadata = async () => {
    try {
      setRefreshing(true);
      const data = await playlistService.getPlaylistById(playlistId);
      const ownerUserResponse = await usersService.fetchUserById(
        data.owner_id
      );
      setOwnerUser(ownerUserResponse);
      setPlaylist(data);
      await refreshPlaylistSongs();
    } catch (error: any) {
      showToast(
        error.message || "Error al recargar la playlist",
        "error"
      );
    } finally {
      setRefreshing(false);
    }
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
            resetPlaylistSongs();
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

  const handleSongOptionsPress = (song: Song) => {
    setSelectedSong(song);
    setShowOptions(true);
  };

  const handleSongsOptionsClose = () => {
    setShowOptions(false);
    setSelectedSong(null);
  };

  const handleFavoritePress = async () => {
    if (!selectedSong || likedSongsPlaylistId === null) {
      showToast("Error al agregar canción a favoritos", "error");
      return;
    }
    likedSongPressed(
      user,
      selectedSong.id,
      selectedSong,
      visitorDislike,
      visitorLike
    );
  };

  const handleTrashPress = async () => {
    if (!selectedSong || !playlist) return;
    try {
      if (playlist.id === likedSongsPlaylistId){
        removeLikedSong(selectedSong.id);
      }else{
        await playlistService.removeSongFromPlaylist(playlist.id, selectedSong.id);
      }
      updateCurrentPlaylistFromDeletion(playlist,selectedSong.id);
      handleSongsOptionsClose();
      showToast(
        `Canción "${selectedSong?.title}" eliminada de "${playlist?.name}"`,
        "success"
      );
    } catch (error: any) {
      showToast(error.message || "Error al eliminar canción", "error");
    }
  };

  const handleResultPress = async (item: SearchItem) => {
    console.log("entra a resultado presionado")
    if (item.type !== "song" || !playlist) return;
    try {
      let addedSongId;
      if (playlist.id === likedSongsPlaylistId){
        console.log("justo a punto de agregar la cancion a favoritos")
        if (await addLikedSong(item.id, user)){
          console.log("lo termina agregando a favoritos sin excepciones")
          addedSongId = item.id;
        }else{
          throw new Error("La cancion ya está en favoritos");
        }
      }else{
        console.log("justo a punto de agregar la cancion a la playlist")
        addedSongId = (await playlistService.addSongToPlaylist(
          playlist.id,
          item.id,
          user
        )).song_id;
      }

      const addedSong = await catalogService.getSongsByIds([
          addedSongId,
        ]);
      updateCurrentPlaylistFromAddition(playlist,addedSong[0]);
      showToast(`Canción "${item.title}" agregada`, "success");
        
    } catch (error: any) {
      console.log("error al agregar la cancion a la playlist, mostrando error en toast")
      showToast(error.message || "Error al agregar canción", "error");
    }
  };

  const handleRecommendationPress = async (song: Song) => {
    console.log("Recommendation pressed:", song.title);
    if (!playlist) return;
    try {
      let addedSongId;
      if (playlist.id === likedSongsPlaylistId) {
        console.log("Adding recommended song to favorites");
        if (await addLikedSong(song.id, user)) {
          addedSongId = song.id;
        } else {
          throw new Error("La canción ya está en favoritos");
        }
      } else {
        console.log("Adding recommended song to playlist");
        addedSongId = (await playlistService.addSongToPlaylist(
          playlist.id,
          song.id,
          user
        )).song_id;
      }

      const addedSong = await catalogService.getSongsByIds([addedSongId]);
      updateCurrentPlaylistFromAddition(playlist, addedSong[0]);
      showToast(`Canción "${song.title}" agregada`, "success");
    } catch (error: any) {
      console.log("Error adding recommended song to playlist");
      showToast(error.message || "Error al agregar canción", "error");
    }
  };

  const handleReproducePlaylist = async () => {
    if (!playlist || !user) return;
    let allSongIds: string[] = songs.map(s => s.id);
    try {
      if (playlist.cant_songs && playlist.cant_songs > allSongIds.length) {
        const fullIds = await playlistService.getPlaylistSongsIds(playlist.id, 0, playlist.cant_songs);
        if (Array.isArray(fullIds) && fullIds.length) {
          allSongIds = fullIds;
        }
      }
    } catch (e) {
      console.warn('PlaylistDetail: No se pudieron recuperar todos los IDs, usando los cargados', e);
    }

    const availableSongs = songs.filter(song => !isSongBlocked(song, user.country));
    const availableSongIds = availableSongs.map(song => song.id);
    
    if (availableSongIds.length === 0) {
      showToast("No hay canciones disponibles para reproducir en esta playlist", "error");
      return;
    }

    const source = `playlist ${playlist.name}`;
    await handlePlayPauseForQueue(player, availableSongIds, isShuffleActive, source);
  
    const taskPayload = {
      endpoint: `${METRICS_URL}/play-playlist`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      payload: {
        user_id: user.id,
        playlist_id: playlist.id,
        region: user.country || 'AR',
      },
      max_attempts: 3,
      timeout: 30,
    };

    console.log('Enqueuing play-playlist task:', taskPayload);
    await orchestratorService.enqueueTask(taskPayload);
  };

  const handleSharePlaylist = async () => {
    if (!playlist) return;
    setShowSharePanel(true);

  };

  const handleSharePlaylistCopyLink = async () => {
    if (!playlist) return;
    const link = MELODIA_PLAYLIST_REDIRECTION_WEB_URL + playlist.id;
    await Clipboard.setStringAsync(link);
    showToast("Enlace copiado al portapapeles", "success");
  };

  const handleSharePlaylistOnExternalApp = async () => {
    if (!playlist || !user) return;
    const link = MELODIA_PLAYLIST_REDIRECTION_WEB_URL + playlist.id;
    
    try {
      const result = await Share.share({
        message: `Escuchá esta playlist: ${playlist.name}\n${link}`,
        title: playlist.name
      });

      if (result.action === Share.sharedAction) {
        showToast("Playlist compartida", "success");
        
        // Enviar métrica de compartir playlist
        const taskPayload = {
          endpoint: `${METRICS_URL}/share-playlist`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          payload: {
            user_id: user.id,
            playlist_id: playlist.id,
            region: user.country || 'AR',
          },
          max_attempts: 3,
          timeout: 30,
        };
        await orchestratorService.enqueueTask(taskPayload);
      } else if (result.action === Share.dismissedAction) {
        console.log("Share dismissed");
      }
    } catch (error: any) {
      await Clipboard.setStringAsync(link);
      showToast("Enlace copiado al portapapeles", "success");
    }
  };

  const handleShareWithFriend = async (friendId: string) => {
    if (!playlist || !user) return;
    console.log("compartiendo con un amigo: ", friendId);
    try{
      await notificationsService.sendNotificationForSharedPlaylist(
        user?.id??"",
        user?.username??"",
        playlist.name,
        friendId,
        playlist.frontpage_image_url || null,
        playlist.id
      );
      showToast("Playlist compartida con éxito", "success");
    } catch (error: any) {
      showToast(error.message || "Error al compartir la playlist", "error");
    }
  }

  const shouldIEditPlaylist = () => {
    if (!playlist || !user) return false;
    return playlist.owner_id === user.id;
  };

  const isPublicPlaylist = () => {
    if (!playlist) return false;
    return playlist.public;
  };

  const handlePlayPause = async () => {
    if (!playlist || !user) return;
    
    const availableSongs = songs.filter(song => !isSongBlocked(song, user.country));
    
    if (availableSongs.length === 0) {
      showToast("No hay canciones disponibles para reproducir en esta playlist", "error");
      return;
    }

    const source = `playlist ${playlist.name}`;
    await handlePlayPauseForQueue(player, availableSongs.map(song => song.id), isShuffleActive, source);
  };

  const handleShuffle = async () => {
    const newShuffleState = handleToggleShuffle(isShuffleActive);
    setIsShuffleActive(newShuffleState);

    if (!newShuffleState) {
      const source = playlist ? `playlist ${playlist.name}` : undefined;
      await updateQueueToOriginalOrder(player, songs.map(song => song.id), source);
    }
  };

  const handleSongPress = async (song: Song, indexInPage: number) => {
    if (!playlist || !player || !user) return;

    if (isSongBlocked(song, user.country)) {
      showToast("Esta canción no está disponible en tu región", "error");
      return;
    }

    const source = `playlist ${playlist.name}`;
    const state = player.getState?.();
    const currentSource = state?.currentSource || null;

    try {
      if (currentSource === source) {
        const queue = state?.queueItems || [];
        const idxInQueue = queue.indexOf(song.id);
        if (idxInQueue >= 0) {
          await player.setCurrent(idxInQueue, 0);
          await player.play();
          return;
        }
      }

      let allSongIds: string[] = songs.map(s => s.id);
      try {
        if (playlist.cant_songs && playlist.cant_songs > allSongIds.length) {
          const fullIds = await playlistService.getPlaylistSongsIds(playlist.id, 0, playlist.cant_songs);
          if (Array.isArray(fullIds) && fullIds.length) {
            allSongIds = fullIds;
          }
        }
      } catch (e) {
        console.warn('PlaylistDetail: No se pudieron recuperar todos los IDs, usando los cargados', e);
      }

      const targetIndex = allSongIds.indexOf(song.id);
      if (targetIndex >= 0) {
        await player.loadQueue(allSongIds, targetIndex, source);
        await player.play();
      } else {
        await player.loadQueue([song.id], 0, source);
        await player.play();
      }
    } catch (error) {
      console.warn('PlaylistDetail: Failed to handle song press', error);
      showToast('No se pudo reproducir la canción seleccionada', 'error');
    }
  };

  const handleSavePlaylistOnLibrary = async () => {
    if (!playlist) return;
    
    setIsLoadingLibrary(true);
    try {
      if (inLibrary) {
        await removeFromLibrary(playlistId);
        showToast("Playlist eliminada de tu biblioteca", "success");
      } else {
        await addToLibrary(playlistId);
        showToast("Playlist agregada a tu biblioteca", "success");
      }
    } catch (error: any) {
      showToast(error.message || "Error al actualizar la biblioteca", "error");
    } finally {
      setIsLoadingLibrary(false);
    }
  };

  useEffect(() => {
    if (!player) return;
    const unsubscribe = player.addStateChangeListener?.((state) => {
      setIsPlaying(state.isPlaying);
    });
    return unsubscribe;
  }, [player]);

  //======= AUXILIARS =======
  const updateCurrentPlaylistFromAddition = (
    playlist: Playlist,
    addedSong: Song
  ) => {
    const updatedPlaylist = {
      ...playlist,
      cant_songs: playlist.cant_songs + 1,
    };
    setPlaylist(updatedPlaylist);
    updatePlaylist(updatedPlaylist);
    addSong(addedSong,playlist.cant_songs === songs.length);
  };

  const updateCurrentPlaylistFromDeletion = (
    playlist: Playlist,
    songId: string
  ) => {
    removeSong(songId);
    const updatedPlaylist = {
      ...playlist,
      cant_songs: playlist.cant_songs - 1,
    };
    setPlaylist(updatedPlaylist);
    updatePlaylist(updatedPlaylist);
  };

  const visitorDislike = () => {
    if (!selectedSong || !playlist) return;
    if (playlist.id === likedSongsPlaylistId) {
      updateCurrentPlaylistFromDeletion(playlist, selectedSong.id);
    }
  };

  const visitorLike = () => {
    if (!selectedSong || !playlist) return;
    if (playlist.id === likedSongsPlaylistId) {
      updateCurrentPlaylistFromAddition(playlist, selectedSong);
    }
  };


  const resetState = () => {
    setPlaylist(null);
    resetPlaylistSongs();
    setSlidePanelVisible(false);
    setShowSearchView(false);
    setQuery("");
    setShowOptions(false);
    setSelectedSong(null);
    setOwnerUser(null);
    setIsPlaying(false);
    setIsShuffleActive(false);
  };

  return {
    playlist,
    songs,
    loading,
    refreshing,
    visible: slidePanelVisible,
    showSearchView,
    query,  
    results,
    loadingSearch,
    errorSearch,
    showOptions,
    selectedSong,
    showEditPlaylistData,
    ownerUser,
    setShowSearchView,
    setSlidePanelVisible,
    setQuery,
    showToast,
    handleDelete,
    handleTogglePrivacy,
    handleAddSong,
    handleResultPress,
    handleSongsOptionsClose,
    handleFavoritePress,
    handleTrashPress,
    handleSongOptionsPress,
    handleReproducePlaylist,
    handleSharePlaylist,
    handleSongPress,
    setShowEditPlaylistData,
    resetState,
    shouldIEditPlaylist,
    isPublicPlaylist,
    isPlaying,
    setIsPlaying,
    currentSource,
    currentSongId,
    isShuffleActive,
    setIsShuffleActive,
    handlePlayPause,
    handleShuffle,
    loadMorePlaylistSongs,
    loadingSongs,
    loadingMorePlaylistSongs,
    refreshPlaylistSongs,
    refreshPlaylistMetadata,
    showSharePanel,
    setShowSharePanel,
    handleSharePlaylistOnExternalApp,
    handleSharePlaylistCopyLink,
    handleShareWithFriend,
    handleSavePlaylistOnLibrary,
    inLibrary,
    isLoadingLibrary,
    // Recommendations disabled for regular playlists
    // recommendations,
    // loadingRecommendations,
    // errorRecommendations,
    // handleRecommendationPress,
  };
}
