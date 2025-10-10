import React, { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator, Alert, Animated, TouchableOpacity, ScrollView, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { playlistService } from "@/services/playlistService";
import { Playlist, PlaylistSong } from "@/types/playlist";
import { usePlaylists } from "@/context/playlist-context";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import PlaylistHeader from "@/components/playlist/PlaylistHeader";
import PlaylistActions from "@/components/playlist/PlaylistActions";
import SongList from "@/components/playlist/SongList";
import AppText from "@/components/AppText";
import SlidePanel from "@/components/SlidePanel";
import SearchBar from "@/components/SearchBar";
import SearchOverlay from "../search/SearchOverlay";
import CatalogSearchResults from "@/components/playlist/CatalogSearchResults";
import { SearchItem } from "@/features/search";
import { useSlideSearch } from "@/components/playlist/SlideSearch";

interface ToastState {
  visible: boolean;
  message: string;
  type: "error" | "success";
}

export default function PlaylistDetailScreen() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const router = useRouter();
  const { removePlaylist, updatePlaylist } = usePlaylists();
  const [slidePanelVisible, setSlidePanelVisible] = useState(false);
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songIds, setSongIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastState>({ visible: false, message: "", type: "error" });
  const [toastOpacity] = useState(new Animated.Value(0));
  const [showSearchView, setShowSearchView] = useState(false);
  const { query, setQuery, results, loadingSearch, errorSearch } = useSlideSearch(300);

  const showToast = (message: string, type: "error" | "success") => {
    setToast({ visible: true, message, type });
    Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();

    setTimeout(() => {
      Animated.timing(toastOpacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
        setToast({ visible: false, message: "", type: "error" });
      });
    }, 3000);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await playlistService.getPlaylistById(playlistId);
        const songIdsResponse = await playlistService.getPlaylistSongs(playlistId);
  
        setPlaylist(data);
        setSongIds(songIdsResponse);
      } catch (error: any) {
        console.error("Error fetching playlist:", error);
        showToast(error.message || "Error al cargar playlist", "error");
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
            console.error("Error deleting playlist:", error);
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
      const updated: Playlist = { ...playlist, public: !playlist.public };
      setPlaylist(updated);
      updatePlaylist(updated);
    } catch (error: any) {
      console.error("Error toggling privacy:", error);
      showToast(error.message || "Error al cambiar privacidad", "error");
    }
  };

  const handleShare = () => {
    showToast("Funcionalidad de compartir no implementada", "error");
  };

  const handleAddSong=()=>{
    setSlidePanelVisible(true);
  }

  const handleResultPress = async (item: SearchItem) => {
    if (item.type !== "song") return;
    setShowSearchView(false);
    if (!playlist) {
      showToast("Playlist no encontrada", "error");
      return;
    }
  
    try {
      const addedSong = await playlistService.addSongToPlaylist(playlist.id, item.id);
      setSongIds(prev => [...prev, addedSong.song_id]);
      console.log("los ids SON",songIds);
      const updatedPlaylist = { ...playlist, cant_songs: playlist.cant_songs + 1 };
      setPlaylist(updatedPlaylist);
      showToast(`Canción "${item.title}" agregada`, "success");
      updatePlaylist(updatedPlaylist);
    } catch (error: any) {
      console.error("Error agregando canción:", error);
      showToast(error.message || "Error al agregar canción", "error");
    }
  };

  if (loading)
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={COLORS.textPrimary} size="large" />
      </View>
    );

  if (!playlist) return <AppText style={styles.loading}>Playlist no encontrada</AppText>;

  return (
<View style={styles.container}>
  {/* Contenido scrolleable */}
  <ScrollView 
    style={styles.scrollContainer}
    contentContainerStyle={{ paddingBottom: 40 }}
    showsVerticalScrollIndicator={true}
  >
    <HeaderAlt transparent />
    <PlaylistHeader playlist={playlist} />
    <PlaylistActions
      playlist={playlist}
      onShare={handleShare}
      onTogglePrivacy={handleTogglePrivacy}
      onEdit={() => showToast("Funcionalidad de editar no implementada", "error")}
      onDelete={handleDelete}
    />
    <SongList 
      songsIds={songIds}
      cantSongs={playlist.cant_songs}
      onAddSong={handleAddSong}
    />
  </ScrollView>

  {/* Overlay: Toast */}
  {toast.visible && (
    <Animated.View
      style={[
        styles.toast,
        { 
          backgroundColor: toast.type === "error" ? "#FF4D4F" : "#4CAF50",
          opacity: toastOpacity 
        },
      ]}
    >
      <AppText style={styles.toastText}>{toast.message}</AppText>
    </Animated.View>
  )}

  {/* Overlay: SlidePanel */}
  <SlidePanel
    visible={slidePanelVisible}
    onClose={() => {
      setSlidePanelVisible(false);
      setShowSearchView(false);
    }}
    direction="bottom"
  >
    <View>
      <AppText style={styles.title}>Agregar canción</AppText>
      <SearchBar
        value={query}
        placeholder="Buscar canciones"
        editable={false}
        onPress={() => setShowSearchView(true)}
      />
    </View>

    {showSearchView && (
      <View style={styles.searchOverlay}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => setShowSearchView(false)}>
          <AppText style={{ color: "#fff", fontSize: 25 }}>x</AppText>
        </TouchableOpacity>

        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar canciones"
          autoFocus
          editable
        />

        <CatalogSearchResults
          results={results}
          onPressItem={handleResultPress}
          loading={loadingSearch}
          error={errorSearch}
        />
      </View>
    )}
  </SlidePanel>
</View>

  );
}

const styles = StyleSheet.create({
  scrollArea: {
    marginVertical: 15,
    flex: 1,
  },
  actionsContainer: {
    zIndex: 10,
    backgroundColor: "#0B0B0B",
  },
  container: { flex: 1,backgroundColor: "#0B0B0B" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B0B0B" },
  loading: { color: COLORS.textPrimary, fontSize: 16, marginTop: 40, textAlign: "center" },
  toast: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    zIndex: 999,
    alignItems: "center",
  },
  toastText: { color: "#fff", fontWeight: "600" },
  stickySearchBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    backgroundColor: "#0B0B0B",
    paddingBottom: 8,
  },
  title: { color: COLORS.textPrimary, fontSize: 20, marginTop: 16, fontWeight: "600" , textAlign: "center",paddingBottom: 16},
  searchOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0008",
    padding: 16,
  },
  closeBtn: {
    marginTop: 16,
    alignSelf: "flex-start",
    backgroundColor: "transparent",
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,

  },
  scrollContainer: {
    flexGrow: 1,              // Permite que el contenido crezca más allá del viewport
    backgroundColor: "#0B0B0B", // Mismo color base para continuidad visual
    paddingHorizontal: 16,      // Margen lateral uniforme
    paddingTop: 8,              // Pequeño espacio superior
    paddingBottom: 40,          // Espacio para evitar que el último elemento quede pegado
  },
});
