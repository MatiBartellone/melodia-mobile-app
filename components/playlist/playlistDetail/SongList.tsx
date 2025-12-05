import { View, TouchableOpacity, StyleSheet, FlatList, ListRenderItem,ActivityIndicator } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Song } from "@/types/song";
import PlaylistSong from "../playlistSong/PlaylistSong";
import { ReactNode, useCallback } from "react";
import SongSkeleton from "../playlistSong/SongSkeleton";


interface SongListProps {
  songs: Song[];
  onAddSong?: () => void;
  cantSongs: number;
  onSongOptionsPress: (song: Song) => void;
  onSongPress?: (song: Song, index: number) => void;
  loadMorePlaylistSongs: () => void;
  refreshPlaylistSongs: () => void;
  ListHeaderComponent?: ReactNode;    
  loadingMore?: boolean;
  refreshing: boolean;
  isSortable?: boolean;
  playlistName?: string;
}
  
export default function SongList({ songs, onAddSong, cantSongs, onSongOptionsPress, onSongPress, loadMorePlaylistSongs, refreshPlaylistSongs, ListHeaderComponent, loadingMore, isSortable = false, playlistName ,refreshing }: SongListProps) {

    if (cantSongs === 0) {
      return (
        <View style={styles.emptyWrapper}>
          {ListHeaderComponent}
          {onAddSong && (
            <TouchableOpacity style={styles.addButton} onPress={onAddSong}>
              <AppText style={styles.addButtonText}>+ Agregar a esta playlist</AppText>
            </TouchableOpacity>
          )}
          <AppText style={styles.emptyText}>Aún no hay canciones en esta playlist</AppText>
        </View>
      );
    }
  const renderSong: ListRenderItem<Song> = useCallback(
    ({ item, index }) => (
      <PlaylistSong
        song={item}
        index={index}
        playlistName={playlistName}
        onSongOptionsPress={onSongOptionsPress}
        onSongPress={onSongPress ? (s) => onSongPress(s, index) : undefined}
      />
    ),
    [onSongOptionsPress, onSongPress, playlistName]
  );

  return (
    <FlatList
      data={songs}
      keyExtractor={(item) => item.id.toString()}
      renderItem={renderSong}
      contentContainerStyle={[styles.container, isSortable && styles.containerSorting]}
      refreshing={refreshing}
      onRefresh={refreshPlaylistSongs}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
        const scrollPosition = contentOffset.y + layoutMeasurement.height;
        const halfway = contentSize.height / 3;
        if (scrollPosition >= halfway) {
          loadMorePlaylistSongs();
        }
      }}
      scrollEventThrottle={100}
      ListHeaderComponent={() => ListHeaderComponent}
      ListEmptyComponent={<SongSkeleton />}
      ListFooterComponent={
        loadingMore ? (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator size="large" color="#999" />
          </View>
        ) : null
      }

    />
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 0, paddingBottom: 140 },
  containerSorting: { paddingBottom: 200 },
  emptyWrapper: {
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: 0,
    paddingTop: 0,
    backgroundColor: "#0B0B0B",
    minHeight: 400,
  },
  emptyText: {
    color: "#888",
    fontSize: 16,
    textAlign: "center",
    marginTop: 100,
  },
  addButton: {
    backgroundColor: COLORS.neutral,
    borderRadius: 30,
    alignItems: "center",
    paddingVertical: 14,
    width: "95%",
    marginVertical: 15,
    alignSelf: "center",
  },
  addButtonText: { color: "black", fontWeight: "600", fontSize: 16 },
});