import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import { Song } from "@/types/song";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";
import { isSongBlocked, getScheduledDisplayText } from "@/utils/songValidation";
import { useUser } from "@/context/user-context";

interface Props {
  song: Song;
  index: number;
  collectionState?: string; // "publicado" | "programado" | "bloqueado-admin"
  onPress?: () => void;
  onMore?: () => void;
}

const TrackItem: React.FC<Props> = ({
  song,
  index,
  collectionState,
  onPress,
  onMore,
}) => {
  const { user } = useUser();
  const isAnticipated = Boolean((song as any).anticipated);
  const isBlockedByRegionOrState = isSongBlocked(song, user.country);
  const scheduledText = getScheduledDisplayText(song);
  const isDisabled =
    (collectionState === "programado" && !isAnticipated) ||
    collectionState === "bloqueado-admin" ||
    isBlockedByRegionOrState;
  const duration = (song as any).duration_ms
    ? formatDuration((song as any).duration_ms)
    : "";

  return (
    <TouchableOpacity
      onPress={() => !isDisabled && onPress && onPress()}
      activeOpacity={isDisabled ? 1 : 0.7}
    >
      <View style={[styles.row, isDisabled && styles.disabled]}>
        <View style={styles.info}>
          <View style={styles.titleContainer}>
            <AppText style={[styles.title, isDisabled && styles.textDisabled]} numberOfLines={1}>
              {song.title}
            </AppText>
            {scheduledText && (
              <View style={[styles.statusBadge, song.anticipated ? styles.anticipatedBadge : styles.scheduledBadge]}>
                <AppText style={styles.statusText}>{scheduledText}</AppText>
              </View>
            )}
          </View>

          <View style={styles.metaRow}>
            <AppText style={[styles.sub, isDisabled && styles.textDisabled]} numberOfLines={1}>
              {(song as any).artists_names?.join(", ")}
            </AppText>
            <AppText style={[styles.dot, isDisabled && styles.textDisabled]}>·</AppText>
            <AppText style={[styles.durationInline, isDisabled && styles.textDisabled]}>{duration}</AppText>
          </View>
        </View>

        <View style={styles.right}>
          <TouchableOpacity
            onPress={() => !isDisabled && onMore && onMore()}
            style={styles.moreBtn}
            accessibilityRole="button"
            disabled={isDisabled}
          >
            <Feather
              name="more-vertical"
              size={20}
              color={isDisabled ? "#555" : COLORS.textSecondary}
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
    paddingHorizontal: 16,
  },
  info: { flex: 1, paddingRight: 8 },
  title: { color: COLORS.textPrimary, fontSize: 16 },
  sub: { color: COLORS.textSecondary, fontSize: 13 },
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
  duration: { color: COLORS.textSecondary, marginRight: 8, fontSize: 13 },
  playBtn: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 6 },
  playText: { color: COLORS.primary },
  playDisabled: { color: "rgba(255,255,255,0.35)" },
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
});

export default TrackItem;
