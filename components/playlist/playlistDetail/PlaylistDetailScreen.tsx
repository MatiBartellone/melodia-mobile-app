import React from "react";
import { View, StyleSheet, ActivityIndicator, Modal, Pressable, TouchableOpacity, ImageBackground, Share } from "react-native";
import AppText from "@/components/AppText";
import { useRouter } from "expo-router";
import { COLORS } from "@/constants/colors";
import { usePlaylistDetail } from "./usePlaylistDetail";
import PlaylistContent from "./PlaylistContent";
import AddSongSlidePanel from "./customSlidePanel/AddSongSlidePanel";
import {SongOptionsSlidePanel} from "../playlistSong/SongOptionsSlidePanel";
import { usePlaylists } from "@/context/playlist-context";
import EditPlaylistDataSlidePanel from "./customSlidePanel/EditPlaylistDataSlidePanel";
import { usePaginatedSortablePlaylistSongs } from "./orderUtils/usePaginatedSortablePlaylistSongs";
import ShareSlidePanel from "@/components/ShareSlidePanel";

export default function PlaylistDetailScreen({
  playlistId,
  refreshTrigger,
  madeForYouSubtitle
}: {
  playlistId: string;
  refreshTrigger?: number;
  madeForYouSubtitle?: string;
}) {
  const state = usePlaylistDetail(playlistId);
  const sortableState = usePaginatedSortablePlaylistSongs(playlistId);
  const {showToast} = usePlaylists();
  const router = useRouter();

  React.useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0) {
      state.refreshPlaylistMetadata();
    }
  }, [refreshTrigger]);

  React.useEffect(() => {
    console.log('[PlaylistDetailScreen] sortingMode changed:', sortableState.sortingMode);
    console.log('[PlaylistDetailScreen] sortableSongs length:', sortableState.sortableSongs.length);
    console.log('[PlaylistDetailScreen] state.songs length:', state.songs.length);
    
    if (sortableState.sortingMode && sortableState.sortableSongs.length === 0) {
      console.log('[PlaylistDetailScreen] Fetching sortable songs...');
      sortableState.fetchSortableSongs(true);
    }
  }, [sortableState.sortingMode]);

  if (state.loading)
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={COLORS.textPrimary} size="large" />
      </View>
    );

  if (!state.playlist)
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.skeletonWrapper}>
          <View style={styles.skeletonHeader} />
          <View style={styles.skeletonList}>
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
          </View>
        </View>

        <Modal visible transparent animationType="fade" onRequestClose={() => router.replace("/(tabs)")}>
          <Pressable style={styles.modalOverlay} onPress={() => router.replace("/(tabs)")}>
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <View style={styles.modalImageContainer}>
                <ImageBackground
                  source={require("@/assets/images/dark-background.png")}
                  style={styles.modalBg}
                  resizeMode="cover"
                  imageStyle={{ borderRadius: 12 }}
                >
                  <View style={styles.modalContent}>
                    <AppText weight="bold" style={styles.modalTitle}>Parece que hubo un error</AppText>
                    <AppText style={styles.modalText}>Lo sentimos... La playlist no está disponible.</AppText>
                    <TouchableOpacity style={styles.modalButton} onPress={() => router.replace("/(tabs)")}>
                      <AppText style={styles.modalButtonText}>Volver a Home</AppText>
                    </TouchableOpacity>
                  </View>
                </ImageBackground>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    );

  const displaySongs = sortableState.sortingMode ? sortableState.sortableSongs : state.songs;

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <PlaylistContent
        loadingMoreSongs={state.loadingMorePlaylistSongs}
        refreshing={state.refreshing}
        playlist={state.playlist}
        ownerUser={state.ownerUser}
        songs={displaySongs}
        onShare={() => state.handleSharePlaylist()}
        onSave={() => state.handleSavePlaylistOnLibrary()}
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
        currentSource={state.currentSource}
        loadMorePlaylistSongs={state.loadMorePlaylistSongs}
        refreshPlaylistSongs={state.refreshPlaylistMetadata}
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
        inLibrary={state.inLibrary}
        isLoadingLibrary={state.isLoadingLibrary}
        madeForYouSubtitle={madeForYouSubtitle}
        onBackPress={handleBack}
      />

      <AddSongSlidePanel 
        visible={state.visible}
        setSlidePanelVisible={state.setSlidePanelVisible}
        showSearchView={state.showSearchView}
        setShowSearchView={state.setShowSearchView}
        query={state.query}
        setQuery={state.setQuery}
        results={state.results}
        loadingSearch={state.loadingSearch}
        errorSearch={state.errorSearch}
        handleResultPress={state.handleResultPress}
        showRecommendations={false}
      />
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
      <ShareSlidePanel 
        visible={state.showSharePanel}
        setSlidePanelVisible={state.setShowSharePanel}
        onCopyLink={state.handleSharePlaylistCopyLink}
        onShareExternally={state.handleSharePlaylistOnExternalApp}
        onShareWithFriend={state.handleShareWithFriend}
        itemPhotoUrl={state.playlist.frontpage_image_url}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0B0B0B" },
  loading: { color: COLORS.textPrimary, fontSize: 16, marginTop: 40, textAlign: "center" },
  skeletonWrapper: { width: "100%", alignItems: "center", paddingTop: 24 },
  skeletonHeader: { width: "43%", aspectRatio: 1, backgroundColor: "#1E1E1E", marginBottom: 12, alignSelf: "center", marginTop: -20, borderRadius: 8 },
  skeletonList: { width: "100%", paddingHorizontal: 16, marginTop: 12 },
  skeletonItem: { width: "86%", height: 48, backgroundColor: "#232323", borderRadius: 8, marginBottom: 20, alignSelf: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", paddingHorizontal: 20 },
  modalCard: { width: "100%", maxWidth: 320, height: 240, backgroundColor: "transparent", padding: 0, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: 'hidden' },
  modalImageContainer: { 
    width: "100%", 
    height: "100%", 
    justifyContent: "center", 
    alignItems: "center" 
  },
  modalBg: { 
    width: "100%", 
    height: "100%", 
    justifyContent: "center", 
    alignItems: "center"
  },
  modalContent: {
    width: "100%",
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 18, marginBottom: 10, textAlign: "center", paddingHorizontal: 8 },
  modalText: { color: "#ccc", textAlign: "center", marginBottom: 16, fontSize: 14, lineHeight: 20, paddingHorizontal: 12, flexWrap: "wrap" },
  modalButton: { backgroundColor: "rgba(34, 34, 34, 0.9)", paddingVertical: 12, paddingHorizontal: 26, borderRadius: 8 },
  modalButtonText: { color: COLORS.textPrimary, fontWeight: "600" }
});
