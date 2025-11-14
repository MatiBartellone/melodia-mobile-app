import React from "react";
import { View, Image, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { Playlist } from "@/types/playlist";
import { COLORS } from "@/constants/colors";

interface PlaylistHeaderProps {
  playlist: Playlist;
  isSortable?: boolean;
}

export default function PlaylistHeader({ playlist, isSortable = false }: PlaylistHeaderProps) {
  return (
    <View style={[styles.container, isSortable && styles.containerSorting]}>
      {playlist.frontpage_image_url ? (
        <Image source={{ uri: playlist.frontpage_image_url }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <MusicalNoteIcon color="#888" size={64} />
        </View>
      )}

      <AppText weight="bold" style={styles.name}>{playlist.name}</AppText>
      <AppText style={styles.details}>
        {playlist.cant_songs} canciones {playlist.public ? "· Pública" : "· Privada"}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", marginTop: -40 },
  containerSorting: { marginTop: 40 },
  image: { width: 160, height: 160, borderRadius: 12, backgroundColor: "#222" },
  placeholder: { alignItems: "center", justifyContent: "center" },
  name: { color: COLORS.textPrimary, fontSize: 20, marginTop: 16 },
  details: { color: "#888", marginTop: 6, fontSize: 14 },
});
