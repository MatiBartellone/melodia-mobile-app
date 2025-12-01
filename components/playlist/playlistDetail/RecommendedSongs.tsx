import React from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import AppText from "@/components/AppText";
import { Song } from "@/types/song";
import { MusicalNoteIcon } from "@/utils/icons";
import { isSongBlocked } from "@/utils/songValidation";
import { useUser } from "@/context/user-context";
import { COLORS } from "@/constants/colors";

const formatDuration = (ms: number | undefined) => {
  if (!ms) return "";
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

interface RecommendedSongsProps {
  songs: Song[];
  onPressSong: (song: Song) => void;
  loading?: boolean;
  error?: string | null;
}

export default function RecommendedSongs({
  songs,
  onPressSong,
  loading,
  error,
}: RecommendedSongsProps) {
  const { user } = useUser();

  if (loading) {
    return (
      <View style={styles.container}>
        <AppText style={styles.title}>Recomendaciones para ti</AppText>
        <ActivityIndicator color="#fff" style={{ marginTop: 12 }} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <AppText style={styles.title}>Recomendaciones para ti</AppText>
        <AppText style={{ color: "red", marginTop: 12 }}>{error}</AppText>
      </View>
    );
  }

  if (!songs.length) {
    return (
      <View style={styles.container}>
        <AppText style={styles.title}>Recomendaciones para ti</AppText>
        <AppText style={{ color: "#aaa", marginTop: 12 }}>
          No hay recomendaciones disponibles
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppText style={styles.title}>Recomendaciones para ti</AppText>
      <ScrollView style={{ marginTop: 12 }}>
        {songs.map((song) => {
          const isBlocked = isSongBlocked(song, user.country);

          return (
            <TouchableOpacity
              key={song.id}
              style={[
                styles.itemContainer,
                isBlocked && styles.itemContainerBlocked,
              ]}
              onPress={() => !isBlocked && onPressSong(song)}
              disabled={isBlocked}
            >
              {song.cover_url ? (
                <Image
                  source={{ uri: song.cover_url }}
                  style={[
                    styles.itemImage,
                    isBlocked && styles.itemImageBlocked,
                  ]}
                />
              ) : (
                <View
                  style={[
                    styles.placeholderIcon,
                    isBlocked && styles.placeholderIconBlocked,
                  ]}
                >
                  <MusicalNoteIcon
                    size={50}
                    color={isBlocked ? "#555" : "#fff"}
                  />
                </View>
              )}

              <View style={{ flex: 1, marginLeft: 12 }}>
                <AppText
                  style={[styles.itemTitle, isBlocked && styles.itemTextBlocked]}
                >
                  {song.title}
                </AppText>
                <AppText
                  style={[
                    styles.itemSubtitle,
                    isBlocked && styles.itemTextBlocked,
                  ]}
                >
                  {song.artists_names?.join(", ") || "Artista desconocido"}
                  {song.duration_ms ? ` • ${formatDuration(song.duration_ms)}` : ""}
                </AppText>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  itemContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  itemImage: {
    width: 50,
    height: 50,
    borderRadius: 4,
    marginRight: 12,
  },
  itemTitle: {
    color: "#fff",
    fontWeight: "600",
  },
  itemSubtitle: {
    color: "#aaa",
    fontSize: 12,
  },

  // Blocked styles
  itemContainerBlocked: {
    opacity: 0.5,
  },
  itemImageBlocked: {
    opacity: 0.5,
  },
  placeholderIcon: {
    width: 50,
    height: 50,
    borderRadius: 4,
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  placeholderIconBlocked: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  itemTextBlocked: {
    color: "#555",
  },
});
