import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { Song } from "@/types/song";
import { COLORS } from "@/constants/colors";

interface Props {
  song: Song;
  index: number;
  collectionState?: string; // "publicado" | "programado"
  onPress?: () => void;
}

const TrackItem: React.FC<Props> = ({ song, index, collectionState, onPress }) => {
  const isDisabled = (collectionState === "programado") && !(song as any).is_early_release;
  const duration = (song as any).duration_ms
    ? formatDuration((song as any).duration_ms)
    : "";

  return (
    <TouchableOpacity onPress={() => !isDisabled && onPress && onPress()} activeOpacity={isDisabled ? 1 : 0.7}>
      <View style={[styles.row, isDisabled && styles.disabled]}>
        <AppText style={styles.index}>{String(index + 1).padStart(2, "0")}</AppText>

        <View style={styles.info}>
          <AppText style={styles.title} numberOfLines={1}>{song.title}</AppText>
          <AppText style={styles.sub}>{(song as any).artist_names?.join(", ")}</AppText>
        </View>

        <View style={styles.right}>
          <AppText style={styles.duration}>{duration}</AppText>
          {/* No individual play button */}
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
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.03)" },
  index: { width: 34, color: COLORS.textSecondary },
  info: { flex: 1, paddingRight: 8 },
  title: { color: COLORS.textPrimary, fontSize: 16 },
  sub: { color: COLORS.textSecondary, fontSize: 13, marginTop: 4 },
  right: { alignItems: "flex-end", width: 90 },
  duration: { color: COLORS.textSecondary, marginBottom: 8 },
  playBtn: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 6 },
  playText: { color: COLORS.primary },
  playDisabled: { color: "rgba(255,255,255,0.35)" },
  disabled: { opacity: 0.6 },
});

export default TrackItem;