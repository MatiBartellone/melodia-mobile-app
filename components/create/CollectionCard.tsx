import React from "react";
import { View, TouchableOpacity, Image, StyleSheet } from "react-native";
import AppText from "../AppText";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";

export default function CollectionCard({
  cover,
  title,
  artists,
  songs,
  genre,
  type,
  selected,
  onPress,
}: {
  cover?: string | null;
  title: string;
  artists: { id: string; name: string }[];
  songs: { id: string; title: string }[];
  genre?: string;
  type?: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  const maxSongsToShow = 4;
  // Defensive: ensure songs is always an array to avoid runtime errors
  const songsArr = Array.isArray(songs) ? songs : [];
  return (
    <TouchableOpacity
      style={[
        styles.card,
        selected && styles.cardActive,
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {cover ? (
        <Image source={{ uri: cover }} style={styles.cover} />
      ) : (
        <View style={styles.cover}>
          <Feather name="image" size={38} color="#aaa" />
        </View>
      )}
      <AppText weight="bold" style={styles.title}>{title}</AppText>
      <View style={styles.artistsRow}>
        {artists.map(a => (
          <AppText
            key={a.id}
            style={styles.artistTag}
          >
            {a.name}
          </AppText>
        ))}
      </View>
      <AppText style={styles.songCount}>
        {songsArr.length} canción{songsArr.length !== 1 ? "es" : ""}
      </AppText>
      {genre && (
        <AppText style={styles.genre}>
          <Feather name="tag" size={12} color="#aaa" /> {genre}
        </AppText>
      )}
      {type && (
        <View style={styles.typeWrap}>
          <AppText style={styles.typeText}>{type === "single" ? "Single" : type}</AppText>
        </View>
      )}
      <View style={{ marginTop: 10, width: "100%" }}>
        <AppText weight="bold" style={styles.songsLabel}>Canciones</AppText>
        {songsArr.slice(0, maxSongsToShow).map(song => (
          <View key={song.id} style={styles.songRow}>
            <Feather name="music" size={15} color={COLORS.secondary} />
            <AppText style={styles.songTitle}>{song.title}</AppText>
          </View>
        ))}
        {songsArr.length > maxSongsToShow && (
          <AppText style={styles.moreSongs}>
            +{songsArr.length - maxSongsToShow} más
          </AppText>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 210,
    height: 320,
    backgroundColor: "#1a1a1a",
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    marginBottom: 2,
    justifyContent: "flex-start",
    position: "relative",
  },
  cardActive: {
    borderColor: "#6024C0",
    borderWidth: 2,
    backgroundColor: "#1a0b2e",
    shadowColor: "#6024C0",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    transform: [{ scale: 1.02 }],
  },
  cover: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: "#181818",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: "#fff", fontSize: 16, marginTop: 10, textAlign: "center" },
  artistsRow: { flexDirection: "row", flexWrap: "wrap", marginTop: 2, marginBottom: 2, justifyContent: "center" },
  artistTag: {
    color: "#fff",
    backgroundColor: "rgba(29,185,84,0.12)",
    borderRadius: 8,
    paddingHorizontal: 8,
    marginRight: 6,
    fontSize: 12,
    marginBottom: 2,
  },
  songCount: { color: "#aaa", fontSize: 13, marginTop: 2 },
  genre: { color: "#aaa", fontSize: 12, marginTop: 4 },
  typeWrap: { marginTop: 6, backgroundColor: "rgba(255,255,255,0.02)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  typeText: { color: "#ccc", fontSize: 12 },
  songsLabel: { color: "#fff", fontSize: 13, marginBottom: 4 },
  songRow: { flexDirection: "row", alignItems: "center", marginBottom: 2, marginLeft: 2 },
  songTitle: { color: "#fff", marginLeft: 7, fontSize: 13 },
  moreSongs: { color: "#aaa", fontSize: 12, marginTop: 2 },
});