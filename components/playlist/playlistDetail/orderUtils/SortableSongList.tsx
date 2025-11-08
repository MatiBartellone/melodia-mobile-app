import DraggableFlatList from "react-native-draggable-flatlist";
import {SortablePlaylistSong} from "./SortablePlaylistSong";
import { Song } from "@/types/song";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Playlist } from "@/types/playlist";
import { PublicUser } from "@/types/user";
import { User } from "@/types/user";
import PlaylistMetadaHeader from "../PlaylistMetadaHeader";
import { ActivityIndicator, View } from "react-native";
import SongSkeleton from "../../playlistSong/SongSkeleton";
interface SortableSongsListProps {
    songs: Song[];
    loadMore: () => void;
    onOrderChange: (songs: Song[]) => void;
    loadingMore: boolean;
    playlist: Playlist;
    ownerUser: PublicUser | null;
    onShare: () => void;
    onSave: () => void;
    onTogglePrivacy: () => void;
    onDelete: () => void;
    onAddSong: () => void;
    onReproducePlaylist: () => void;
    onEditPlaylistData: () => void;
    shouldIEditPlaylist: () => boolean;
    isPublicPlaylist: () => boolean;
    isPlaying: boolean;
    onSortPress: () => void;
    refresh: () => void;
    user: User | null;
    onSortCancel: () => void;
    onSortSave: () => void;
}

export function SortableSongsList({ songs, loadMore, onOrderChange, loadingMore, playlist, ownerUser, onShare, onSave, onTogglePrivacy, onDelete, onAddSong, onReproducePlaylist, onEditPlaylistData, shouldIEditPlaylist, isPublicPlaylist, isPlaying, onSortPress, refresh, user, onSortCancel, onSortSave }: SortableSongsListProps) {
  return (
    <DraggableFlatList
      data={songs}
      keyExtractor={(item) => item.id}
      renderItem={({ item, drag, isActive }) => (
        <SortablePlaylistSong song={item} onLongPress={drag} isActive={isActive} />
      )}
      onDragEnd={({ data }) => onOrderChange(data)}
      // onEndReached={loadMore}
      onEndReachedThreshold={0.3}
      ListFooterComponent={
        loadingMore ? (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator size="large" color="#999" />
          </View>
        ) : null
      }
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
        const scrollPosition = contentOffset.y + layoutMeasurement.height;
        const halfway = contentSize.height / 3;
        if (scrollPosition >= halfway) {
          loadMore();
        }
      }}
      ListEmptyComponent={<SongSkeleton />}
      ListHeaderComponent={
                <PlaylistMetadaHeader
                  playlist={playlist}
                  ownerUser={ownerUser}
                  onShare={onShare}
                  onSave={onSave}
                  onTogglePrivacy={onTogglePrivacy}
                  onDelete={onDelete}
                  onAddSong={onAddSong}
                  onReproducePlaylist={onReproducePlaylist}
                  onEditPlaylistData={onEditPlaylistData}
                  shouldIEditPlaylist={shouldIEditPlaylist}
                  isPublicPlaylist={isPublicPlaylist}
                  isPlaying={isPlaying}
                  onSort={onSortPress}
                  refresh={refresh}
                  user={user}
                  isSortable={true}
                  onSortCancel={onSortCancel}
                  onSortSave={onSortSave}
                />
              }
    />
  );
}
