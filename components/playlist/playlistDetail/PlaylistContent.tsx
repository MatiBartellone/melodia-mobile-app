import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import PlaylistHeader from "@/components/playlist/playlistDetail/PlaylistHeader";
import PlaylistActions from "@/components/playlist/playlistDetail/PlaylistActions";
import SongList from "@/components/playlist/playlistDetail/SongList";
import { Playlist } from "@/types/playlist";
import { Song } from "@/types/song";
import ReproductionBar from "@/components/playlist/playlistDetail/ReproductionBar";
import { PublicUser } from "@/types/user";
// import { visualizeUser } from "@/services/usersService";
import { useUser } from "@/context/user-context";
import { usePlaylists } from "@/context/playlist-context";

export default function PlaylistContent({
  playlist,
  ownerUser,
  songs,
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
}: {
  playlist: Playlist;
  ownerUser: PublicUser|null;
  songs: Song[];
  onShare: () => void;
  onSave: () => void;
  onTogglePrivacy: () => void;
  onDelete: () => void;
  onAddSong: () => void;
  onSongOptionsPress: (song: Song) => void;
  onReproducePlaylist: () => void;
  onEditPlaylistData: () => void;
  shouldIEditPlaylist: () => boolean,
  isPublicPlaylist: () => boolean,
  isPlaying: boolean,
}) {
  const { user } = useUser();
  const { refresh } = usePlaylists();

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 40 }}>
      <HeaderAlt transparent onPress={() => {refresh()}} />
      <PlaylistHeader playlist={playlist} />
      {user?.id === ownerUser?.id && (
        <PlaylistActions
          playlist={playlist}
          onTogglePrivacy={onTogglePrivacy}
          onEdit={onEditPlaylistData}
          onDelete={onDelete}
          onCreate={onAddSong}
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
      <SongList songs={songs} cantSongs={playlist.cant_songs} onAddSong={onAddSong} onSongOptionsPress={onSongOptionsPress}/>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, backgroundColor: "#0B0B0B", paddingHorizontal: 16, paddingTop: 8 },
});
