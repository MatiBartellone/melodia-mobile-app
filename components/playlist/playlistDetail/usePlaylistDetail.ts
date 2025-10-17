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

export function usePlaylistDetail(playlistId: string) {
  const router = useRouter();
  const { removePlaylist, updatePlaylist, likedSongsPlaylistId, addLikedSong, removeLikedSong } = usePlaylists();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [slidePanelVisible, setSlidePanelVisible] = useState(false);
  const [showSearchView, setShowSearchView] = useState(false);
  const { query, setQuery, results, loadingSearch, errorSearch } =
    useSlideSearch(300);
  const [showOptions, setShowOptions] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [ownerUser, setOwnerUser] = useState<PublicUser|null>(null);
  const { likedSongPressed , showToast} = usePlaylists();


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
        showToast(error.message || "Error al cargar el detalle de la playlist", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [playlistId]);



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

  const handleSongOptionsPress = (song: Song) => {
    setSelectedSong(song);
    setShowOptions(true);
  };

  const handleSongsOptionsClose = () => {
    setShowOptions(false);
    setSelectedSong(null);
  };

  
  const handleFavoritePress = async () => {
    if (!selectedSong || likedSongsPlaylistId === null){
      showToast("Error al agregar canción a favoritos", "error");
      return;
    }
    likedSongPressed(selectedSong.id,
      selectedSong,
      visitorDislike,
      visitorLike);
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
      showToast(`Canción "${selectedSong?.title}" eliminada de "${playlist?.name}"`, "success");
      
    } catch (error: any) {
      showToast(error.message || "Error al eliminar canción", "error");
    }
  };

  const handleResultPress = async (item: SearchItem) => {
    if (item.type !== "song" || !playlist) return;
    console.log("se quiso agregar un canción a una playlist cuando el LikedSongsPlaylistID es",likedSongsPlaylistId);
    console.log("siendo la plalist en la que estamos la que tiene el id",playlist.id);
    try {
      let addedSongId;
      if (playlist.id === likedSongsPlaylistId){
        console.log("como eran iguales se despacha a addLikedSong")
        await addLikedSong(item.id);
        addedSongId = item.id;
        console.log("se agregó correctamente la cancion a favoritos del contexto ");

      }else{
        addedSongId = (await playlistService.addSongToPlaylist(
          playlist.id,
          item.id
        )).song_id;
      }

      const addedSong = await catalogService.getSongsByIds([
          addedSongId,
        ]);
      updateCurrentPlaylistFromAddition(playlist,addedSong[0]);
      showToast(`Canción "${item.title}" agregada`, "success");
        
    } catch (error: any) {
      showToast(error.message || "Error al agregar canción", "error");
    }
    console.log("sale de handleResultPress");
  };

  const handleReproducePlaylist = () => {
    if (!playlist) return;
    showToast(`Reproducir "${playlist.name}" aún no implementado`, "error");
  };

  //======= AUXILIARS =======
    const updateCurrentPlaylistFromAddition = (playlist: Playlist,addedSong:Song) => {
    const updatedPlaylist = { ...playlist, cant_songs: playlist.cant_songs + 1 };
    setPlaylist(updatedPlaylist);
    updatePlaylist(updatedPlaylist);
    if (!songs.some(song => song.id === addedSong.id)){
      setSongs((prev) => [...prev, addedSong]);
    }
  };

  const updateCurrentPlaylistFromDeletion=(playlist: Playlist,songId:string)=>{
    console.log("el songId al updatear la playlist actual de una eliminación es ",songId);
    console.log("el playlist al updatear la playlist actual de una eliminación es ",playlist);
    console.log("songs previo a eliminación",songs);
    setSongs(prev => prev.filter(song => song.id !== songId));
    console.log("songs post eliminación",songs);
    const updatedPlaylist = { ...playlist, cant_songs: playlist.cant_songs - 1 };
    setPlaylist(updatedPlaylist);
    updatePlaylist(updatedPlaylist);
  }

  const visitorDislike = () => {
    if (!selectedSong || !playlist) return;
    if (playlist.id === likedSongsPlaylistId){
      console.log("quitaste corazón desde dentro de la playlist de tus me gusta ")
      updateCurrentPlaylistFromDeletion(playlist,selectedSong.id);
    }
  }
  
  const visitorLike = () => {
    if (!selectedSong || !playlist) return;
    if (playlist.id === likedSongsPlaylistId){
      console.log("agregaste corazón desde dentro de la playlist de tus me gusta ")
      updateCurrentPlaylistFromAddition(playlist,selectedSong);
    }
  }



  const resetState = () => {
    setPlaylist(null);
    setSongs([]);
    setSlidePanelVisible(false);
    setShowSearchView(false);
    setQuery("");
    setShowOptions(false);
    setSelectedSong(null);
    setOwnerUser(null);
  };


  return {
    playlist,
    songs,
    loading,
    visible: slidePanelVisible,

    showSearchView,
    query,

    results,
    loadingSearch,
    errorSearch,
    showOptions,
    selectedSong,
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
    resetState,
  };
}
