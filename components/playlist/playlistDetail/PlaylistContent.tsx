import React from "react";
import { View, StyleSheet } from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import PlaylistHeader from "@/components/playlist/playlistDetail/PlaylistHeader";
import PlaylistActions from "@/components/playlist/playlistDetail/PlaylistActions";
import SongList from "@/components/playlist/playlistDetail/SongList";
import { Playlist } from "@/types/playlist";
import { Song } from "@/types/song";
import ReproductionBar from "@/components/playlist/playlistDetail/ReproductionBar";
import { PublicUser } from "@/types/user";
import { useUser } from "@/context/user-context";
import { usePlaylists } from "@/context/playlist-context";

export default function PlaylistContent({
  playlist,
  ownerUser,
  songs,
  loadingMoreSongs,
  onShare,
  onSave,
  onTogglePrivacy,
  onDelete,
  onAddSong,
  onSongOptionsPress,
  onReproducePlaylist,
  onEditPlaylistData,
  shouldIEditPlaylist,
  isPublicPlaylist,
  isPlaying,
  loadMorePlaylistSongs,
  refreshPlaylistSongs,
  onSort,
}: {
  playlist: Playlist;
  ownerUser: PublicUser | null;
  songs: Song[];
  loadingMoreSongs: boolean;
  onShare: () => void;
  onSave: () => void;
  onTogglePrivacy: () => void;
  onDelete: () => void;
  onAddSong: () => void;
  onSongOptionsPress: (song: Song) => void;
  onReproducePlaylist: () => void;
  onEditPlaylistData: () => void;
  shouldIEditPlaylist: () => boolean;
  isPublicPlaylist: () => boolean;
  isPlaying: boolean;
  loadMorePlaylistSongs: () => void;
  refreshPlaylistSongs: () => void;
  onSort: () => void;
}) {
  const { user } = useUser();
  const { refresh } = usePlaylists();

  return (
    <View style={styles.container}>
      <SongList
        loadingMore={loadingMoreSongs}
        songs={songs}
        cantSongs={playlist.cant_songs}
        onAddSong={onAddSong}
        onSongOptionsPress={onSongOptionsPress}
        loadMorePlaylistSongs={loadMorePlaylistSongs}
        refreshPlaylistSongs={refreshPlaylistSongs}
        ListHeaderComponent={
          <>
            <HeaderAlt transparent onPress={() => refresh()} />
            <PlaylistHeader playlist={playlist} />

            {user?.id === ownerUser?.id && (
              <PlaylistActions
                playlist={playlist}
                onTogglePrivacy={onTogglePrivacy}
                onEdit={onEditPlaylistData}
                onDelete={onDelete}
                onCreate={onAddSong}
                onSort={onSort}
              />
            )}

            <ReproductionBar
              ownerUser={ownerUser}
              onShare={onShare}
              onSave={onSave}
              onReproducePlaylist={onReproducePlaylist}
              shouldIEditPlaylist={shouldIEditPlaylist}
              isPublicPlaylist={isPublicPlaylist}
              isPlaying={isPlaying}
            />
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0B", paddingHorizontal: 16, paddingTop: 8 },
});
