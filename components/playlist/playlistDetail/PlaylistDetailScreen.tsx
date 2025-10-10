import React from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { usePlaylistDetail } from "./usePlaylistDetail";
import PlaylistContent from "./PlaylistContent";
import AddSongSlidePanel from "./AddSongSlidePanel";
import PlaylistToast from "./PlaylistToast";

export default function PlaylistDetailScreen() {
  const state = usePlaylistDetail();

  if (state.loading)
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={COLORS.textPrimary} size="large" />
      </View>
    );

  if (!state.playlist)
    return <AppText style={styles.loading}>Playlist no encontrada</AppText>;

  return (
    <View style={styles.container}>
      <PlaylistContent
        playlist={state.playlist}
        songIds={state.songIds}
        onShare={() => state.showToast("Compartir no implementado", "error")}
        onTogglePrivacy={state.handleTogglePrivacy}
        onDelete={state.handleDelete}
        onAddSong={state.handleAddSong}
      />

      <PlaylistToast toast={state.toast} opacity={state.toastOpacity} />
      <AddSongSlidePanel {...state} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0B" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B0B0B" },
  loading: { color: COLORS.textPrimary, fontSize: 16, marginTop: 40, textAlign: "center" },
});
