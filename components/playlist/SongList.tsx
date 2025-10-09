import React from "react";
import { View, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { PlaylistSong } from "@/types/playlist";
import { COLORS } from "@/constants/colors";

interface SongListProps {
  songs: PlaylistSong[];
  onAddSong: () => void;
}

export default function SongList({ songs, onAddSong }: SongListProps) {
  return (
    <ScrollView style={styles.container}>
      {songs.length > 0 ? (
        songs.map((song) => (
          <View key={song.song_id} style={styles.songItem}>
            <MusicalNoteIcon color="#aaa" size={20} />
            <AppText style={styles.songText}>Canción {song.song_id}</AppText>
          </View>
        ))
      ) : (
        <TouchableOpacity style={styles.addButton} onPress={onAddSong}>
          <AppText style={styles.addButtonText}>+ Agregar a esta playlist</AppText>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, marginTop: 24, paddingHorizontal: 16 },
  songItem: { flexDirection: "row", alignItems: "center", backgroundColor: "#111", borderRadius: 8, padding: 12, marginBottom: 10 },
  songText: { color: "#ddd", marginLeft: 12 },
  addButton: { marginTop: 40, backgroundColor: COLORS.neutral, borderRadius: 30, alignItems: "center", paddingVertical: 14 },
  addButtonText: { color: "black", fontWeight: "600", fontSize: 16 },
});
