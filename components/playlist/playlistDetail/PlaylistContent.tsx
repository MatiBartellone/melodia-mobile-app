import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import PlaylistHeader from "@/components/playlist/PlaylistHeader";
import PlaylistActions from "@/components/playlist/PlaylistActions";
import SongList from "@/components/playlist/SongList";
import { Playlist } from "@/types/playlist";
import { Song } from "@/types/song";

export default function PlaylistContent({
  playlist,
  songs,
  onShare,
  onTogglePrivacy,
  onDelete,
  onAddSong,
}: {
  playlist: Playlist;
  songs: Song[];
  onShare: () => void;
  onTogglePrivacy: () => void;
  onDelete: () => void;
  onAddSong: () => void;
}) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 40 }}>
      <HeaderAlt transparent />
      <PlaylistHeader playlist={playlist} />
      <PlaylistActions
        playlist={playlist}
        onShare={onShare}
        onTogglePrivacy={onTogglePrivacy}
        onEdit={() => {}}
        onDelete={onDelete}
        onCreate={onAddSong}
      />
      <SongList songs={songs} cantSongs={playlist.cant_songs} onAddSong={onAddSong} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, backgroundColor: "#0B0B0B", paddingHorizontal: 16, paddingTop: 8 },
});
