import { View, Image, StyleSheet, TouchableOpacity } from "react-native";
import AppText from "@/components/AppText";
import { Playlist } from "@/types/playlist";
import { COLORS } from "@/constants/colors";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MusicalNoteIcon } from "@/utils/icons";

interface PlaylistHeaderProps {
  playlist: Playlist;
  isSortable?: boolean;
  onBackPress?: () => void;
  subtitle?: string; // Para "Made For You" playlists
}

const isMadeForYouPlaylist = (playlist: Playlist): boolean => {
  return playlist.playlist_type === "discover_weekly" || 
         (playlist.playlist_type?.startsWith("daily_mix_") ?? false);
};

export default function PlaylistHeader({ playlist, isSortable = false, onBackPress, subtitle }: PlaylistHeaderProps) {
  const insets = useSafeAreaInsets();
  const coverUri = playlist.frontpage_image_url || null;

  const isMadeForYou = isMadeForYouPlaylist(playlist);
  
  return (
    <LinearGradient
      colors={[COLORS.tertiary, COLORS.background]}
      start={[0, 0]}
      end={[0, 1]}
      style={[styles.wrap, isSortable && styles.wrapSorting, { paddingTop: insets.top + 20 }]}
    >
      {!isSortable && onBackPress && (
        <TouchableOpacity
          onPress={onBackPress}
          style={[styles.backBtn, { top: insets.top + 16 }]}
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      )}

      {coverUri ? (
        <Image source={{ uri: coverUri }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.placeholder]}>
          <MusicalNoteIcon color={COLORS.textSecondary} size={80} />
        </View>
      )}
      <View style={styles.meta}>  

      {!isMadeForYou && (
        <AppText weight="bold" style={styles.title} numberOfLines={2}>
          {playlist.name}
        </AppText>
      )}

      {isMadeForYou && subtitle ? (
        <AppText style={styles.madeForYouSubtitle}>{subtitle}</AppText>
      ) : (
        !isMadeForYou && (
          <View style={styles.infoRow}>
          <AppText style={styles.detailText}>
            {playlist.cant_songs} {playlist.cant_songs === 1 ? 'canción' : 'canciones'}
          </AppText>
          <AppText style={styles.dot}>·</AppText>
          <AppText style={styles.detailText}>
            {playlist.public ? "Pública" : "Privada"}
          </AppText>
        </View>
        )
      )}

      </View>
    </LinearGradient>
    
  );
}

const COVER_SIZE = 240;

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    marginBottom: 20,
    alignItems: "center",
  },
  wrapSorting: {
    paddingTop: 0,
  },
  backBtn: {
    position: "absolute",
    left: 16,
    backgroundColor: "transparent",
  },
  cover: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 6,
  },
  placeholder: {
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  meta: {
    marginTop: 12,
    width: "100%",
    paddingHorizontal: 16,
    alignItems: "flex-start",
  },
  title: { 
    fontSize: 24, 
    color: COLORS.textPrimary, 
    marginTop: 10 
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  detailText: { 
    color: COLORS.textSecondary, 
    fontSize: 13 
  },
  dot: { 
    marginHorizontal: 8, 
    color: COLORS.textSecondary 
  },

  madeForYouSubtitle: { 
    color: COLORS.textSecondary, 
    marginTop: 12, 
    fontSize: 13,
    textAlign: "left",
    paddingHorizontal: 0,
    lineHeight: 18,
  },
});
