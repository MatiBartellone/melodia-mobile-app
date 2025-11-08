import DraggableFlatList from "react-native-draggable-flatlist";
import {SortablePlaylistSong} from "./SortablePlaylistSong";
import { Song } from "@/types/song";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
interface SortableSongsListProps {
    songs: Song[];
    loadMore: () => void;
    onOrderChange: (songs: Song[]) => void;
    loadingMore: boolean;
}

export function SortableSongsList({ songs, loadMore, onOrderChange, loadingMore }: SortableSongsListProps) {
  return (
    <DraggableFlatList
      data={songs}
      keyExtractor={(item) => item.id}
      renderItem={({ item, drag, isActive }) => (
        <SortablePlaylistSong song={item} onLongPress={drag} isActive={isActive} />
      )}
      onDragEnd={({ data }) => onOrderChange(data)}
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      ListFooterComponent={<LoadingSpinner visible={loadingMore} />}
    />
  );
}
