import React from "react";
import { View, Image, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { Song } from "@/types/song";
import { GripVerticalIcon } from "lucide-react-native";
import { MusicalNoteIcon } from "@/utils/icons";
type Props = {
  song: Song;
  onLongPress: () => void; // llamado con `drag`
  isActive: boolean; // indica si se está arrastrando
};

export function SortablePlaylistSong({ song, onLongPress, isActive }: Props) {
  return (
    <TouchableOpacity
      style={[styles.container, isActive && styles.active]}
      onLongPress={onLongPress}
      delayLongPress={100}
      activeOpacity={0.7}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      {song.cover_url ? (
        <Image source={{ uri: song.cover_url }} style={styles.cover} />
      ) : (
        <View style={styles.placeholder}>
          <MusicalNoteIcon color="white" size={28} />
        </View>
      )}

      <View style={styles.info}>
        <AppText style={styles.title} numberOfLines={1}>
          {song.title}
        </AppText>
        <AppText style={styles.artist} numberOfLines={1}>
          {song.artists_names?.join(", ") || "Artista desconocido"}
        </AppText>
      </View>

      {/* Handle visual para arrastrar */}
      <View style={styles.dragHandle}>
        <GripVerticalIcon color="#aaa" size={22} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#111",
    borderBottomWidth: 1,
    borderBottomColor: "#222",
  },
  active: {
    backgroundColor: "#222",
    opacity: 0.9,
  },
  cover: {
    width: 50,
    height: 50,
    borderRadius: 6,
  },
  placeholder: {
    width: 50,
    height: 50,
    borderRadius: 6,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },
  info: {
    flex: 1,
    marginHorizontal: 10,
  },
  title: {
    fontWeight: "600",
    color: "white",
  },
  artist: {
    color: "#aaa",
    fontSize: 12,
  },
  dragHandle: {
    paddingHorizontal: 6,
  },
});
