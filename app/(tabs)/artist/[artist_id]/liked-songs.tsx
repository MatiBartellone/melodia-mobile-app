import React, { useState } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Dimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { Song } from "@/types/song";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function ArtistLikedSongsScreen() {
  const insets = useSafeAreaInsets();
  const player = usePlayerManager();
  const [isShuffleActive, setIsShuffleActive] = useState(false);
  const [appendedShuffleIds, setAppendedShuffleIds] = useState<string[]>([]);
  const router = useRouter();
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const { user, likedSongs, artist_id } = useLocalSearchParams();
  const artist = typeof user === "string" ? JSON.parse(user) : null;
  const songs = typeof likedSongs === "string" ? JSON.parse(likedSongs) : [];
  const artistId = typeof artist_id === "string" ? artist_id : "";

  const isOwnProfile = artist?.id === artistId;

  if (!artist) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <AppText>No se encontró el artista.</AppText>
      </View>
    );
  }

  const handlePlaySong = async (song: Song) => {
    try {
      if (player.isReady) {
        await player.playSongById(song.id);
      } else {
        console.warn("LikedSongs: PlayerManager not ready");
      }
    } catch (err) {
      console.warn("Play song failed", err);
    }
  };

  const shuffleArray = <T,>(arr: T[]) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const handleShufflePress = async () => {
    if (!player.isReady || !songs.length) return;
    const prevShuffle = isShuffleActive;
    setIsShuffleActive(!prevShuffle); // Cambio optimista visual

    try {
      if (!prevShuffle) {
        const artistSongIds = songs.map((s: Song) => s.id);
        const shuffled = shuffleArray(artistSongIds);

        // Añadir c/id al final de la queue.
        const appended: string[] = [];
        for (const id of shuffled) {
          try {
            await player.addToQueue(id as string);
            appended.push(id as string);
          } catch (e) {
            console.warn("Failed to add to queue", id, e);
          }
        }

        setAppendedShuffleIds(appended);
      } else {
        // Desactivar shuffle: Borro la cola
        const curState = player.getState?.();
        const queue = curState?.queueItems ?? [];
        const tailStart = (curState?.currentIndex ?? 0) + 1;

        // 1) Remover todos los items que estén después del currentIndex
        const indicesToRemove: number[] = [];
        for (let i = queue.length - 1; i >= tailStart; i--) {
          indicesToRemove.push(i);
        }

        for (const idx of indicesToRemove) {
          try {
            await player.removeFromQueue(idx);
          } catch (e) {
            console.warn("Failed to remove from queue at", idx, e);
          }
        }

        setAppendedShuffleIds([]);
      }
    } catch (err) {
      console.warn("Shuffle operation failed", err);
      // Revertir estado visual
      setIsShuffleActive(prevShuffle);
      setToastMessage("No se pudo cambiar el modo aleatorio");
      setToastVisible(true);
    }
  };

  const handlePlayPausePress = async () => {
    const songIds = songs.map((s: Song) => s.id);
    if (!songIds.length) return;
    try {
      if (player.isReady) {
        const state = player.getState?.();
        const isArtistQueue =
          state?.queueItems &&
          state.queueItems.length === songIds.length &&
          state.queueItems.every((id, idx) => id === songIds[idx]);

        if (!isArtistQueue) {
          // Siempre cargar la lista del artista y reproducir
          await player.loadQueue(songIds, 0);
          await player.play();
        } else {
          // Si ya es la queue del artista, alternar play/pause
          if (state.isPlaying) {
            await player.pause();
          } else {
            await player.play();
          }
        }
      } else {
        console.warn("ArtistProfileView: PlayerManager not ready");
      }
    } catch (err) {
      console.warn("Play/pause failed", err);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header con degradé */}
      <LinearGradient
        colors={["#bf94d8ff", COLORS.background]}
        style={styles.headerGradient}
      >
        <TouchableOpacity
          style={[styles.backBtn, { top: insets.top + 8 }]}
          onPress={() => router.push(`/${artistId}`)}
        >
          <Feather name="arrow-left" size={26} color="#fff" />
        </TouchableOpacity>
        {/* Nombre del artista en el borde inferior */}
        <View style={styles.artistNameContainer}>
          <AppText weight="bold" style={styles.artistName}>
            {artist?.name ?? artist?.username ?? "Artista"}
          </AppText>
        </View>
        {/* Botones en la división del degradé */}
        <View style={styles.actionsRowAbsolute}>
          {!isOwnProfile && (
            <TouchableOpacity style={styles.followButton}>
              <AppText style={styles.followButtonText}>Seguir</AppText>
            </TouchableOpacity>
          )}
          <View style={{ flex: 1 }} />
          <View style={styles.rightButtons}>
            <View style={styles.shuffleBtnContainer}>
              <TouchableOpacity
                onPress={handleShufflePress}
                style={styles.shuffleBtn}
              >
                <Ionicons
                  name="shuffle"
                  size={28}
                  color={
                    isShuffleActive ? COLORS.secondary : COLORS.textSecondary
                  }
                />
              </TouchableOpacity>
              {isShuffleActive && <View style={styles.shuffleDot} />}
            </View>
            <TouchableOpacity style={styles.playBtn} onPress={handlePlayPausePress}>
              <Ionicons name="play" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Lista de canciones */}
      <FlatList
        data={songs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => handlePlaySong(item)}
            style={styles.songItem}
          >
            <Image source={{ uri: item.cover_url }} style={styles.songCover} />
            <View style={styles.songInfo}>
              <AppText style={styles.songTitle}>{item.title}</AppText>
              <AppText style={styles.songCollection}>
                {item.collection_name}
              </AppText>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={{
          paddingTop: BUTTONS_OVERLAP + 8,
          paddingBottom: 24,
        }}
      />
    </View>
  );
}

const HEADER_HEIGHT = 180;
const BUTTONS_OVERLAP = 15;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerGradient: {
    width: SCREEN_WIDTH,
    height: HEADER_HEIGHT,
    justifyContent: "flex-end",
    paddingBottom: 12,
    position: "relative",
  },
  backBtn: {
    position: "absolute",
    top: 18,
    left: 16,
    zIndex: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  artistNameContainer: {
    paddingLeft: 20,
    paddingBottom: 0,
  },
  artistName: {
    fontSize: 26,
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  actionsRowAbsolute: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -BUTTONS_OVERLAP,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    zIndex: 3,
  },
  followButton: {
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 7,
    marginRight: 8,
  },
  followButtonText: { color: "#fff", fontWeight: "bold", fontSize: 15 },
  rightButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  shuffleBtnContainer: {
    alignItems: "center",
    marginRight: 8,
    position: "relative",
  },
  shuffleBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  shuffleDot: {
    position: "absolute",
    bottom: 0,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.secondary,
  },
  playBtn: {
    width: 50,
    height: 50,
    borderRadius: 28,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
    paddingLeft: 2,
  },
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.surface,
    paddingHorizontal: 16,
  },
  songCover: {
    width: 54,
    height: 54,
    borderRadius: 8,
    marginRight: 14,
    backgroundColor: "#eee",
  },
  songInfo: {
    flex: 1,
    justifyContent: "center",
  },
  songTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 2,
  },
  songCollection: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
});
