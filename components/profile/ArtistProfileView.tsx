import React, { useState, useEffect } from "react";
import {
  View,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  StyleSheet,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { catalogService } from "@/services/catalogService";
import type { Song } from "@/types/song";
import { LinearGradient } from "expo-linear-gradient";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import ArtistNavBar from "./ArtistNavBar";
import ArtistInfoSection from "./artist-sections/ArtistInfoSection";
import { ArtistMusicSection } from "./artist-sections/ArtistMusicSection";
import FollowButton from "../buttons/FollowButton";
import SimpleToast from "../toasts/SimpleToast";

interface ArtistProfileViewProps {
  user: ReturnType<typeof useUser>["user"];
  insets: any;
  onBack: () => void;
  onAction: () => void;
  onMoreOptions: () => void;
  onPlay: () => void;
  onShuffle: () => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  navBarOriginalOpacity: Animated.AnimatedAddition<number>;
  isOwnProfile: boolean;
}

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");
const BANNER_HEIGHT = SCREEN_HEIGHT * 0.35;

export default function ArtistProfileView({
  user,
  insets,
  onBack,
  onAction,
  onMoreOptions,
  onPlay,
  onShuffle,
  activeTab,
  onTabChange,
  navBarOriginalOpacity,
  isOwnProfile,
}: ArtistProfileViewProps) {
  const monthlyListeners = 0;
  const bannerHeight = BANNER_HEIGHT + insets.top;
  const [isShuffleActive, setIsShuffleActive] = useState(false);
  const [originalSongIds, setOriginalSongIds] = useState<string[]>([]);
  const [popularSongs, setPopularSongs] = useState<Song[]>([]);
  const [isArtistQueueActive, setIsArtistQueueActive] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [appendedShuffleIds, setAppendedShuffleIds] = useState<string[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const player = usePlayerManager();

  // Cargar canciones populares del artista
  useEffect(() => {
    const fetchSongs = async () => {
      try {
        if (!user.id) return;
        const songs =
          (await catalogService.getSongsByArtist(String(user.id))) || [];
        const publishedSongs = songs.filter(
          (song: Song) => song.state?.toLowerCase() === "publicado"
        );
        setPopularSongs(publishedSongs);
      } catch (err) {
        console.warn("Error fetching artist songs", err);
      }
    };
    fetchSongs();
  }, [user.id]);

  useEffect(() => {
    if (!player.addStateChangeListener) return;
    const unsubscribe = player.addStateChangeListener((state) => {
      setIsPlaying(state.isPlaying);

      // Verifica si la queue actual es la del artista A
      const artistSongIds = popularSongs.map((s) => s.id);
      const isSameQueue =
        state.queueItems.length === artistSongIds.length &&
        state.queueItems.every((id, idx) => id === artistSongIds[idx]);
      setIsArtistQueueActive(isSameQueue);
    });
    // Estado inicial
    const initialState = player.getState?.();
    if (initialState) {
      setIsPlaying(initialState.isPlaying);
      const artistSongIds = popularSongs.map((s) => s.id);
      const isSameQueue =
        initialState.queueItems.length === artistSongIds.length &&
        initialState.queueItems.every((id, idx) => id === artistSongIds[idx]);
      setIsArtistQueueActive(isSameQueue);
    }
    return unsubscribe;
  }, [player, popularSongs]);

  useEffect(() => {
    setOriginalSongIds(popularSongs.map((s) => s.id));
  }, [popularSongs]);

  useEffect(() => {
    if (toastVisible) {
      const timer = setTimeout(() => setToastVisible(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [toastVisible]);

  const renderTabContent = () => {
    switch (activeTab) {
      case "musica":
        return (
          <ArtistMusicSection
            user={user}
            isOwnProfile={isOwnProfile}
            onSeeMorePress={() => onTabChange("informacion")}
            popularSongs={popularSongs}
          />
        );
      case "informacion":
        return <ArtistInfoSection user={user} />;
      default:
        return null;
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
    if (!player.isReady || !popularSongs.length) return;
    const prevShuffle = isShuffleActive;
    setIsShuffleActive(!prevShuffle); // Cambio optimista visual

    try {
      if (!prevShuffle) {
        const artistSongIds = popularSongs.map((s) => s.id);
        const shuffled = shuffleArray(artistSongIds);

        // Añadir c/id al final de la queue.
        const appended: string[] = [];
        for (const id of shuffled) {
          try {
            await player.addToQueue(id);
            appended.push(id);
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

      // callback externo
      onShuffle && onShuffle();
    } catch (err) {
      console.warn("Shuffle operation failed", err);
      // Revertir estado visual
      setIsShuffleActive(prevShuffle);
      setToastMessage("No se pudo cambiar el modo aleatorio");
      setToastVisible(true);
    }
  };

  const handlePlayPausePress = async () => {
    const songIds = popularSongs.map((s) => s.id);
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
    <>
      {/* Banner del artista */}
      <View style={[styles.bannerContainer, { height: bannerHeight }]}>
        {/* Banner background */}
        {user.profilePhoto ? (
          <Image
            source={{ uri: user.profilePhoto }}
            style={styles.bannerImage}
          />
        ) : (
          <LinearGradient
            colors={[COLORS.tertiary, COLORS.primary]}
            style={styles.bannerGradient}
          />
        )}

        {/* Overlay del notch/status bar */}
        <View style={[styles.notchOverlay, { height: insets.top }]} />

        {/* Botón de atrás sobre el banner */}
        <TouchableOpacity
          onPress={onBack}
          style={[styles.bannerBackBtn, { top: insets.top + 10 }]}
        >
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Overlay gradient */}
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.8)"]}
          style={styles.bannerOverlay}
        />

        {/* Nombre del artista */}
        <View style={styles.artistNameContainer}>
          <AppText weight="black" style={styles.artistName}>
            {user.username || "Artista"}
          </AppText>
        </View>
      </View>

      {/* Información del artista */}
      <View style={styles.artistInfoContainer}>
        <AppText style={styles.monthlyListeners}>
          {monthlyListeners.toLocaleString()} oyentes mensuales
        </AppText>

        <View style={styles.artistButtonContainer}>
          <View style={styles.leftButtons}>
            <FollowButton
              isFollowing={user.isFollowing}
              isOwnProfile={isOwnProfile}
              onPress={onAction}
            />

            <TouchableOpacity onPress={onMoreOptions} style={styles.moreBtn}>
              <Feather
                name="more-vertical"
                size={20}
                color={COLORS.textPrimary}
              />
            </TouchableOpacity>
          </View>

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

            <TouchableOpacity
              onPress={handlePlayPausePress}
              style={styles.playBtn}
            >
              <Ionicons
                name={isPlaying && isArtistQueueActive ? "pause" : "play"}
                size={24}
                color="#fff"
              />
            </TouchableOpacity>
          </View>
        </View>
        <SimpleToast visible={toastVisible} message={toastMessage} />
      </View>

      {/* NavBar normal (en su posición original) - SE OCULTA al hacer scroll */}
      <Animated.View style={{ opacity: navBarOriginalOpacity }}>
        <ArtistNavBar activeTab={activeTab} onTabChange={onTabChange} />
      </Animated.View>

      {/* Contenido de las pestañas */}
      {renderTabContent()}
    </>
  );
}

const styles = StyleSheet.create({
  // Estilos del banner
  bannerContainer: {
    width: SCREEN_WIDTH,
    position: "relative",
  },
  bannerImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  bannerGradient: {
    width: "100%",
    height: "100%",
  },
  notchOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 1,
  },
  bannerBackBtn: {
    position: "absolute",
    left: 16,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 20,
  },
  bannerOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "50%",
  },
  artistNameContainer: {
    position: "absolute",
    bottom: 8,
    left: 16,
    right: 16,
  },
  artistName: {
    fontSize: 40,
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },

  // Información del artista
  artistInfoContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.background,
  },
  monthlyListeners: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  artistButtonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  leftButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  moreBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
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

  // Contenido de las pestañas
  tabContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    minHeight: 300,
  },
  tabContentText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    textAlign: "center",
  },
});
