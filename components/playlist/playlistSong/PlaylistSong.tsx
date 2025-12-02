import { Song } from "@/types/song";
import { TouchableOpacity, View, Image } from "react-native";
import AppText from "@/components/AppText";
import { StyleSheet } from "react-native";
import { COLORS } from "@/constants/colors";
import { isSongBlocked, getScheduledDisplayText } from "@/utils/songValidation";
import { useUser } from "@/context/user-context";
import { Feather, Octicons } from "@expo/vector-icons";
import EqualizerBars from "@/components/ui/EqualizerBars";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { usePlaylists } from "@/context/playlist-context";


export default function PlaylistSong({ song, index, playlistName, onSongOptionsPress, onSongPress }: { song: Song; index?: number; playlistName?: string; onSongOptionsPress: (song: Song) => void; onSongPress?: (song: Song) => void }) {
  const { user } = useUser();
  const player = usePlayerManager();
  const { isLikedSong } = usePlaylists();
  const isBlocked = isSongBlocked(song, user.country);
  const scheduledText = getScheduledDisplayText(song);
  
  // No quiero mostrar el tick en la playlist "Tus me gusta"
  const isLikedSongsPlaylist = playlistName === "Tus me gusta";
  
  // Verificar si esta canción está reproduciéndose actualmente
  const playerState = player.getState?.();
  const isCurrentlyPlaying = playerState?.currentSongId === song.id;
  const isPlaying = (playerState?.isPlaying ?? false) && isCurrentlyPlaying;
  
  // Duración formateada
  const duration = (song as any).duration_ms
    ? formatDuration((song as any).duration_ms)
    : "";

  return (
    <TouchableOpacity 
      onPress={() => !isBlocked && onSongPress && onSongPress(song)}
      activeOpacity={isBlocked ? 1 : 0.7}
    >
      <View style={[styles.row, isBlocked && styles.disabled, isCurrentlyPlaying && styles.currentlyPlaying]}>
        <View style={styles.leftSection}>
          {isCurrentlyPlaying ? (
            <View style={styles.playingIndicator}>
              <EqualizerBars 
                isPlaying={isPlaying} 
                color={COLORS.secondary} 
                size={16} 
              />
            </View>
          ) : (
            <Image 
              source={{ uri: song.cover_url || 'https://via.placeholder.com/48' }}
              style={styles.songCover}
            />
          )}
        </View>
        
        <View style={styles.info}>
          <View style={styles.titleContainer}>
            <AppText style={[
              styles.title, 
              isBlocked && styles.textDisabled,
              isCurrentlyPlaying && styles.currentlyPlayingText
            ]} numberOfLines={1}>
              {song.title}
            </AppText>
            {scheduledText && (
              <View style={[styles.statusBadge, song.anticipated ? styles.anticipatedBadge : styles.scheduledBadge]}>
                <AppText style={styles.statusText}>{scheduledText}</AppText>
              </View>
            )}
          </View>

          <View style={styles.metaRow}>
            <AppText style={[
              styles.sub, 
              isBlocked && styles.textDisabled,
              isCurrentlyPlaying && styles.currentlyPlayingSubtext
            ]} numberOfLines={1}>
              {song.artists_names?.join(", ") || "Artista desconocido"}
            </AppText>
            <AppText style={[styles.dot, isBlocked && styles.textDisabled]}>·</AppText>
            <AppText style={[styles.durationInline, isBlocked && styles.textDisabled]}>{duration}</AppText>
          </View>
        </View>

        <View style={styles.right}>
          {!isLikedSongsPlaylist && isLikedSong(song.id) && (
            <Octicons
              name="check-circle-fill"
              size={20}
              color={isBlocked ? "#555" : COLORS.textPrimary}
              style={{ marginRight: 8 }}
            />
          )}
          <TouchableOpacity
            onPress={() => !isBlocked && onSongOptionsPress(song)}
            style={styles.moreBtn}
            accessibilityRole="button"
            disabled={isBlocked}
          >
            <Feather
              name="more-vertical"
              size={20}
              color={isBlocked ? "#555" : COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const formatDuration = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 8,
    marginHorizontal: 8,
    marginVertical: 2,
  },
  leftSection: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  trackNumber: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: "500",
  },
  playingIndicator: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    marginLeft: 8,
  },
  currentlyPlaying: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 8,
    marginHorizontal: 4,
  },
  info: { flex: 1, paddingRight: 8 },
  title: { color: COLORS.textPrimary, fontSize: 16 },
  currentlyPlayingText: {
    color: COLORS.secondary,
    fontWeight: "600",
  },
  sub: { color: COLORS.textSecondary, fontSize: 13 },
  currentlyPlayingSubtext: {
    color: COLORS.textPrimary,
    opacity: 0.8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  dot: {
    color: COLORS.textSecondary,
    marginHorizontal: 6,
    fontSize: 13,
  },
  durationInline: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    minWidth: 90,
  },
  disabled: { opacity: 0.6 },
  textDisabled: { color: "#555" },
  moreBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  
  // Status badge styles
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  scheduledBadge: {
    backgroundColor: "#555",
  },
  anticipatedBadge: {
    backgroundColor: COLORS.primary,
  },
  statusText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  songCover: {
    width: 48,
    height: 48,
    borderRadius: 4,
  },
});
  