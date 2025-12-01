import React from "react";
import { View, Image, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { Playlist } from "@/types/playlist";
import { COLORS } from "@/constants/colors";

interface PlaylistHeaderProps {
  playlist: Playlist;
  isSortable?: boolean;
  subtitle?: string; // Para "Made For You" playlists
}

const isMadeForYouPlaylist = (playlist: Playlist): boolean => {
  return playlist.playlist_type === "discover_weekly" || 
         (playlist.playlist_type?.startsWith("daily_mix_") ?? false);
};

export default function PlaylistHeader({ playlist, isSortable = false, subtitle }: PlaylistHeaderProps) {
  const isMadeForYou = isMadeForYouPlaylist(playlist);
  
  return (
    <View style={[styles.container, isSortable && styles.containerSorting]}>
      {playlist.frontpage_image_url ? (
        <Image source={{ uri: playlist.frontpage_image_url }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <MusicalNoteIcon color="#888" size={64} />
        </View>
      )}

      {!isMadeForYou && (
        <AppText weight="bold" style={styles.name}>{playlist.name}</AppText>
      )}
      
      {isMadeForYou && subtitle ? (
        <AppText style={styles.madeForYouSubtitle}>{subtitle}</AppText>
      ) : (
        !isMadeForYou && (
          <AppText style={styles.details}>
            {playlist.cant_songs} canciones {playlist.public ? "· Pública" : "· Privada"}
          </AppText>
        )
      )}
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
  madeForYouSubtitle: { 
    color: COLORS.textSecondary, 
    marginTop: 12, 
    fontSize: 15,
    textAlign: "center",
    paddingHorizontal: 20,
  },
});
