import { View, StyleSheet } from "react-native";
import SongList from "@/components/playlist/playlistDetail/SongList";
import { Playlist } from "@/types/playlist";
import { Song } from "@/types/song";
import { PublicUser } from "@/types/user";
import { useUser } from "@/context/user-context";
import { usePlaylists } from "@/context/playlist-context";
import PlaylistMetadaHeader from "./PlaylistMetadaHeader";
import {SortableSongsList} from "./orderUtils/SortableSongList";

export default function PlaylistContent({
  playlist,
  ownerUser,
  songs,
  loadingMoreSongs,
  refreshing,
  onShare,
  onSave,
  onTogglePrivacy,
  onDelete,
  onAddSong,
  onSongOptionsPress,
  onSongPress,
  onReproducePlaylist,
  onEditPlaylistData,
  shouldIEditPlaylist,
  isPublicPlaylist,
  isPlaying,
  currentSource,
  loadMorePlaylistSongs,
  refreshPlaylistSongs,
  sortingMode,
  onSortPress,
  onOrderChange,
  onSortCancel,
  onSortSave,
  inLibrary = false,
  isLoadingLibrary = false,
  madeForYouSubtitle,
  onBackPress,
}: {
  playlist: Playlist;
  ownerUser: PublicUser | null;
  songs: Song[];
  loadingMoreSongs: boolean;
  refreshing: boolean;
  onShare: () => void;
  onSave: () => void;
  onTogglePrivacy: () => void;
  onDelete: () => void;
  onAddSong: () => void;
  onSongOptionsPress: (song: Song) => void;
  onSongPress: (song: Song, index: number) => void;
  onReproducePlaylist: () => void;
  onEditPlaylistData: () => void;
  shouldIEditPlaylist: () => boolean;
  isPublicPlaylist: () => boolean;
  isPlaying: boolean;
  currentSource: string | null;
  loadMorePlaylistSongs: () => void;
  refreshPlaylistSongs: () => void;
  sortingMode:boolean;
  onSortPress: () => void;
  onOrderChange: (songs: Song[]) => void;
  onSortCancel: () => void;
  onSortSave: () => void;
  inLibrary?: boolean;
  isLoadingLibrary?: boolean;
  madeForYouSubtitle?: string;
  onBackPress?: () => void;
}) {
  const { user } = useUser();
  const { refresh } = usePlaylists();

  const isMadeForYou = playlist.playlist_type === "discover_weekly" || 
                        (playlist.playlist_type?.startsWith("daily_mix_") ?? false);
  
  let subtitle: string | undefined;
  if (isMadeForYou) {
    subtitle = madeForYouSubtitle;
  }

  return (
    <View style={styles.container}>
      {sortingMode ? (
        <SortableSongsList
          songs={songs}
          loadMore={loadMorePlaylistSongs}
          onOrderChange={onOrderChange}
          loadingMore={loadingMoreSongs}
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
          onSortPress={onSortPress}
          refresh={refresh}
          user={user}
          onSortCancel={onSortCancel}
          onSortSave={onSortSave}
          inLibrary={inLibrary}
          isLoadingLibrary={isLoadingLibrary}
        />
      ) : (
      <SongList
        loadingMore={loadingMoreSongs}
        refreshing={refreshing}
        songs={songs}
        cantSongs={playlist.cant_songs}
        onAddSong={onAddSong}
        onSongOptionsPress={onSongOptionsPress}
        onSongPress={onSongPress}
        loadMorePlaylistSongs={loadMorePlaylistSongs}
        refreshPlaylistSongs={refreshPlaylistSongs}
        playlistName={playlist.name}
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
            currentSource={currentSource}
            onSort={onSortPress}
            refresh={refresh}
            user={user}
            inLibrary={inLibrary}
            isLoadingLibrary={isLoadingLibrary}
            subtitle={subtitle}
            onBackPress={onBackPress}
          />
        }
      />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0B" },
});
