import React from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { usePlaylistDetail } from "./usePlaylistDetail";
import PlaylistContent from "./PlaylistContent";
import AddSongSlidePanel from "./customSlidePanel/AddSongSlidePanel";
import {SongOptionsSlidePanel} from "../playlistSong/SongOptionsSlidePanel";
import { usePlaylists } from "@/context/playlist-context";
import EditPlaylistDataSlidePanel from "./customSlidePanel/EditPlaylistDataSlidePanel";
import { usePaginatedSortablePlaylistSongs } from "./orderUtils/usePaginatedSortablePlaylistSongs";

export default function PlaylistDetailScreen({playlistId}: {playlistId: string}) {
  const state = usePlaylistDetail(playlistId);
  const sortableState = usePaginatedSortablePlaylistSongs(playlistId);
  const {showToast} = usePlaylists();
  if (state.loading)
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={COLORS.textPrimary} size="large" />
      </View>
    );

  if (!state.playlist)
    return <AppText style={styles.loading}>Playlist no encontrada</AppText>;

  // Usar los songs del estado sortable cuando está en modo ordenamiento
  const displaySongs = sortableState.sortingMode ? sortableState.sortableSongs : state.songs;

  return (
    <View style={styles.container}>
      <PlaylistContent
        loadingMoreSongs={state.loadingMorePlaylistSongs}
        playlist={state.playlist}
        ownerUser={state.ownerUser}
        songs={displaySongs}
        onShare={() => state.handleSharePlaylist()}
        onSave={() => showToast("Guardar no implementado", "error")}
        onTogglePrivacy={state.handleTogglePrivacy}
        onDelete={state.handleDelete}
        onAddSong={state.handleAddSong}
        onSongOptionsPress={state.handleSongOptionsPress}
        onSongPress={state.handleSongPress}
        onReproducePlaylist={state.handleReproducePlaylist}
        onEditPlaylistData={() => {
          state.setShowEditPlaylistData(true);
        }}
        shouldIEditPlaylist={state.shouldIEditPlaylist}
        isPublicPlaylist={state.isPublicPlaylist}
        isPlaying={state.isPlaying}
        loadMorePlaylistSongs={state.loadMorePlaylistSongs}
        refreshPlaylistSongs={state.refreshPlaylistSongs}
        onSortPress={() => sortableState.startSortingMode()}
        sortingMode={sortableState.sortingMode}
        onOrderChange={sortableState.onOrderChange}
        onSortCancel={sortableState.cancelOrder}
        onSortSave={async () => {
          try {
            await sortableState.saveOrder();
            showToast("Orden guardado exitosamente", "success");
          } catch (error) {
            showToast("Error al guardar el orden", "error");
          }
        }}

      />

      <AddSongSlidePanel {...state} />
      <SongOptionsSlidePanel 
        showOptions={state.showOptions} 
        selectedSong={state.selectedSong} 
        playlist={state.playlist} 
        handleSongsOptionsClose={state.handleSongsOptionsClose} 
        handleFavoritePress={state.handleFavoritePress} 
        handleTrashPress={state.handleTrashPress} 
        />
      <EditPlaylistDataSlidePanel 
        visible={state.showEditPlaylistData} 
        setSlidePanelVisible={state.setShowEditPlaylistData} 
        playlist={state.playlist}
        />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B0B0B" },
  loading: { color: COLORS.textPrimary, fontSize: 16, marginTop: 40, textAlign: "center" },
});
