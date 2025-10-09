import React, { useEffect, useState } from "react";
import { View, StyleSheet, ActivityIndicator, Alert, Animated } from "react-native";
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

interface ToastState {
  visible: boolean;
  message: string;
  type: "error" | "success";
}

export default function PlaylistDetailScreen() {
  const { playlistId } = useLocalSearchParams<{ playlistId: string }>();
  const router = useRouter();
  const { removePlaylist, updatePlaylist } = usePlaylists();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songs, setSongs] = useState<PlaylistSong[]>([]);
  const [loading, setLoading] = useState(true);

  const [toast, setToast] = useState<ToastState>({ visible: false, message: "", type: "error" });
  const [toastOpacity] = useState(new Animated.Value(0));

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
        const songList = await playlistService.getPlaylistSongs(playlistId);
        setPlaylist(data);
        setSongs(songList);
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
    
  }

  if (loading)
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={COLORS.textPrimary} size="large" />
      </View>
    );

  if (!playlist) return <AppText style={styles.loading}>Playlist no encontrada</AppText>;

  return (
    <View style={styles.container}>
      <HeaderAlt transparent />

      <PlaylistHeader playlist={playlist} />

      <PlaylistActions
        playlist={playlist}
        onShare={handleShare}
        onTogglePrivacy={handleTogglePrivacy}
        onEdit={() => showToast("Funcionalidad de editar no implementada", "error")}
        onDelete={handleDelete}
      />

      <SongList songs={songs} onAddSong={() => handleAddSong} />

      {/* Toast */}
      {toast.visible && (
        <Animated.View
          style={[
            styles.toast,
            { backgroundColor: toast.type === "error" ? "#FF4D4F" : "#4CAF50", opacity: toastOpacity },
          ]}
        >
          <AppText style={styles.toastText}>{toast.message}</AppText>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0B" },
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
});
