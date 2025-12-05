import { useCallback, useEffect } from "react";
import DraggableFlatList, { RenderItemParams } from "react-native-draggable-flatlist";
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
    inLibrary: boolean;
    isLoadingLibrary: boolean;
}

export function SortableSongsList({ songs, loadMore, onOrderChange, loadingMore, playlist, ownerUser, onShare, onSave, onTogglePrivacy, onDelete, onAddSong, onReproducePlaylist, onEditPlaylistData, shouldIEditPlaylist, isPublicPlaylist, isPlaying, onSortPress, refresh, user, onSortCancel, onSortSave, inLibrary, isLoadingLibrary }: SortableSongsListProps) {
  
  useEffect(() => {
    console.log('[SortableSongsList] Received songs:', songs.length, 'items');
    console.log('[SortableSongsList] First 3 song IDs:', songs.slice(0, 3).map(s => s.id));
  }, [songs]);

  const renderItem = useCallback(({ item, drag, isActive }: RenderItemParams<Song>) => {
    console.log('[SortableSongsList] Rendering item:', item.id, item.title);
    return (
      <SortablePlaylistSong 
        song={item} 
        onLongPress={drag} 
        isActive={isActive} 
      />
    );
  }, []);

  return (
    <DraggableFlatList
      data={songs}
      keyExtractor={(item) => {
        console.log('[SortableSongsList] KeyExtractor for:', item.id);
        return item.id;
      }}
      renderItem={renderItem}
      onDragEnd={({ data, from, to }) => {
        console.log('Drag ended:', { from, to, dataIds: data.map(s => s.id) });
        onOrderChange(data);
      }}
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      dragHitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      dragItemOverflow={true}
      animationConfig={{
        damping: 30,
        mass: 0.6,
        stiffness: 200
      }}
      ListFooterComponent={
        loadingMore ? (
          <View style={{ paddingVertical: 20, paddingBottom: 200 }}>
            <ActivityIndicator size="large" color="#999" />
          </View>
        ) : (
          <View style={{ paddingBottom: 200 }} />
        )
      }
      activationDistance={20}
      ListEmptyComponent={() => {
        console.log('[SortableSongsList] ListEmptyComponent rendered - songs.length:', songs.length);
        return <SongSkeleton />;
      }}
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
          inLibrary={inLibrary}
          isLoadingLibrary={isLoadingLibrary}
          isPublicPlaylist={isPublicPlaylist}
          isPlaying={isPlaying}
          onSort={onSortPress}
          refresh={refresh}
          user={user}
          isSortable={true}
          onSortCancel={onSortCancel}
          onSortSave={onSortSave}
          currentSource={null}
          onBackPress={undefined}
        />
      }
    />
  );
}
