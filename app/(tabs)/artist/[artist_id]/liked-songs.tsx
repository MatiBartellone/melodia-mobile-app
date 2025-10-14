import React, { useEffect, useState } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import { playlistService } from "@/services/playlistService";
import { useUser } from "@/context/user-context";
import { usePlaylists } from "@/context/playlist-context";
import fetchWithAuth from "@/utils/fetchWithAuth";
import usersService from "@/services/usersService";

export default function ArtistLikedSongsScreen() {
  const { artist_id } = useLocalSearchParams<{ artist_id: string }>();
  const [artist, setArtist] = useState<any>(null);
  const [songs, setSongs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [shuffleActive, setShuffleActive] = useState(false);

  const { user } = useUser();
  const isOwnProfile = user?.id === artist_id;

  console.log("Artist id", artist_id);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const artistData = await usersService.fetchUserById(artist_id);
        setArtist(artistData);
      } catch (err) {
        console.error("[ArtistLikedSongs] error fetching artist:", err);
        setArtist(null);
      }

      try {
        const liked = await playlistService.getLikedSongsByArtist(String(artist_id));
        setSongs(liked || []);
      } catch (e) {
        setSongs([]);
      } finally {
        setLoading(false);
      }
    };

    if (artist_id) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [artist_id]);

  const handleShuffle = () => {
    setShuffleActive(true);
    if (songs.length > 0) {
      const shuffled = [...songs].sort(() => Math.random() - 0.5);
    }
    setTimeout(() => setShuffleActive(false), 400);
  };

  const handlePlay = () => {
    if (songs.length > 0) {
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" color={COLORS.secondary} />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <AppText weight="bold" style={styles.artistName}>
          {artist?.name ?? artist?.username ?? "Artista no encontrado"}
        </AppText>
      </View>
      <View style={styles.headerActionsRow}>
        {!isOwnProfile && (
          <TouchableOpacity style={styles.followButton}>
            <AppText style={styles.followButtonText}>Seguir</AppText>
          </TouchableOpacity>
        )}
        {!isOwnProfile && (
          <TouchableOpacity style={styles.moreButton}>
            <Feather
              name="more-vertical"
              size={22}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }} />
        <TouchableOpacity
          style={[styles.iconButton, shuffleActive && styles.iconButtonActive]}
          onPress={handleShuffle}
        >
          <Feather name="shuffle" size={22} color={COLORS.textPrimary} />
          {shuffleActive && <View style={styles.dot} />}
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconButton} onPress={handlePlay}>
          <FontAwesome name="play" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Lista de canciones */}
      <FlatList
        data={songs}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={styles.songItem}
            onPress={() => {}}
          >
            <AppText style={styles.songIndex}>{index + 1}</AppText>
            <AppText style={styles.songTitle}>{item.title}</AppText>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ paddingTop: 16 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  artistName: { fontSize: 24, color: COLORS.textPrimary, flex: 1 },
  headerActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  followButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 7,
    marginRight: 8,
  },
  followButtonText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  moreButton: { padding: 8, marginRight: 8 },
  iconButton: {
    padding: 8,
    marginLeft: 8,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  iconButtonActive: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
  },
  dot: {
    position: "absolute",
    bottom: 4,
    alignSelf: "center",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondary,
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.surface,
  },
  songIndex: {
    width: 28,
    color: COLORS.textSecondary,
    fontSize: 16,
    textAlign: "center",
    marginRight: 10,
  },
  songTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
  },
});
