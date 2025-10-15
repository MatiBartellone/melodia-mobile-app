import React from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { usePlaylistDetail } from "./usePlaylistDetail";
import PlaylistContent from "./PlaylistContent";
import AddSongSlidePanel from "./customSlidePanel/AddSongSlidePanel";
// import PlaylistToast from "./PlaylistToast";
import {SongOptionsSlidePanel} from "../playlistSong/SongOptionsSlidePanel";
import SimpleToast from "@/components/toasts/SimpleToast";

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
        ownerUser={state.ownerUser}
        songs={state.songs}
        onShare={() => state.showToast("Compartir no implementado", "error")}
        onSave={() => state.showToast("Guardar no implementado", "error")}
        onTogglePrivacy={state.handleTogglePrivacy}
        onDelete={state.handleDelete}
        onAddSong={state.handleAddSong}
        onSongOptionsPress={state.handleSongOptionsPress}
        onReproducePlaylist={state.handleReproducePlaylist}
      />

      <AddSongSlidePanel {...state} />
      <SongOptionsSlidePanel 
        showOptions={state.showOptions} 
        selectedSong={state.selectedSong} 
        playlistOwnerId={state.playlist?.owner_id} 
        handleSongsOptionsClose={state.handleSongsOptionsClose} 
        handleFavoritePress={state.handleFavoritePress} 
        handleTrashPress={state.handleTrashPress} 
        />
      <SimpleToast visible={state.toast.visible} message={state.toast.message} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B0B0B" },
  loading: { color: COLORS.textPrimary, fontSize: 16, marginTop: 40, textAlign: "center" },
});
