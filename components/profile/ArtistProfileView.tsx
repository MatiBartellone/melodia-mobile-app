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
import {
  handlePlayPauseForQueue,
  handleToggleShuffle,
  updateQueueToOriginalOrder,
} from "@/utils/playback-helpers";
import metricsService from "@/services/metricsService";
import { isSongBlocked } from "@/utils/songValidation";

interface ModalState {
  playlistsVisible: boolean;
  createPlaylistVisible: boolean;
  shareVisible: boolean;
  selectedSong: Song | null;
}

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
  modalState: ModalState;
  setModalState: React.Dispatch<React.SetStateAction<ModalState>>;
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
  modalState,
  setModalState,
}: ArtistProfileViewProps) {
  const { user: currentUser } = useUser();
  const bannerHeight = BANNER_HEIGHT + insets.top;
  const [isShuffleActive, setIsShuffleActive] = useState(false);
  const [originalSongIds, setOriginalSongIds] = useState<string[]>([]);
  const [popularSongs, setPopularSongs] = useState<Song[]>([]);
  const [playCountMap, setPlayCountMap] = useState<Record<string, number>>({});
  const [isArtistQueueActive, setIsArtistQueueActive] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [monthlyListeners, setMonthlyListeners] = useState<number>(0);
  const [artistRanking, setArtistRanking] = useState<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSongId, setCurrentSongId] = useState<string | null>(null);
  const player = usePlayerManager();

  const [isLoadingSongs, setIsLoadingSongs] = useState(true);

  // Cargar canciones populares del artista
  useEffect(() => {
    const fetchSongs = async () => {
      setIsLoadingSongs(true);
      try {
        if (!user.id) return;
        // 1. Todas las canciones del artista (orden de publicación) - incluye donde aparece
        const allSongs =
          (await catalogService.getSongsByArtist(String(user.id))) || [];
        const publishedSongs = allSongs.filter(
          (song: Song) => song.state?.toLowerCase() === "publicado"
        );

        // 2. Top de canciones populares
        let topSongsRes;
        try {
          topSongsRes = await metricsService.getTopSongsByArtist(
            String(user.id)
          );
          console.log("Top songs by artist response:", topSongsRes);
        } catch (err) {
          topSongsRes = { top_items: [] };
        }

        // Obtener reproducciones individuales para todas las canciones
        const playCountPromises = publishedSongs.map(async (song) => {
          try {
            const playData = await metricsService.getSongPlays(song.id);
            return { songId: song.id, count: playData.count || 0 };
          } catch (err) {
            return { songId: song.id, count: 0 };
          }
        });

        const playCountResults = await Promise.all(playCountPromises);
        const initialPlayCountMap: Record<string, number> = {};
        playCountResults.forEach(({ songId, count }) => {
          initialPlayCountMap[songId] = count;
        });

        // 3. Si el top está vacío, usar todas las canciones por orden de publicación
        if (!topSongsRes.top_items || topSongsRes.top_items.length === 0) {
          setPopularSongs(publishedSongs.slice(0, 10)); // Máximo 10
          setPlayCountMap(initialPlayCountMap);
          return;
        }

        // 4. Si hay top, armar el listado combinado
        // a) Mapear top_items a Song usando item_id
        const songMap = Object.fromEntries(
          publishedSongs.map((s) => [s.id, s])
        );
        const topSongs: Song[] = [];
        const finalPlayCountMap = { ...initialPlayCountMap };

        // Procesar máximo 10 canciones del top
        for (const topItem of topSongsRes.top_items.slice(0, 10)) {
          const song = songMap[topItem.item_id];
          if (song) {
            topSongs.push(song);
            // Usar el contador del top si es mayor que el individual
            finalPlayCountMap[topItem.item_id] = Math.max(
              topItem.count, 
              finalPlayCountMap[topItem.item_id] || 0
            );
          }
        }

        // c) Si no llegamos a 10, agregar canciones restantes ordenadas por reproducciones
        if (topSongs.length < 10) {
          const topSongIds = new Set(topSongs.map(s => s.id));
          const remainingSongs = publishedSongs
            .filter((s) => !topSongIds.has(s.id))
            .sort((a, b) => (finalPlayCountMap[b.id] || 0) - (finalPlayCountMap[a.id] || 0))
            .slice(0, 10 - topSongs.length);

          setPopularSongs([...topSongs, ...remainingSongs]);
        } else {
          setPopularSongs(topSongs);
        }

        setPlayCountMap(finalPlayCountMap);
      } catch (err) {
        setPopularSongs([]);
        setPlayCountMap({});
        console.warn("Error fetching artist songs", err);
      } finally {
        setIsLoadingSongs(false);
      }
    };

    fetchSongs();
    const fetchMonthlyListeners = async () => {
      try {
        if (!user.id) return;
        const data = await metricsService.getMonthlyListeners(String(user.id));
        setMonthlyListeners(data.count);
      } catch (err) {
        setMonthlyListeners(0);
      }
    };
    fetchMonthlyListeners();
  }, [user.id]);

  useEffect(() => {
    const fetchArtistRanking = async () => {
      try {
        if (!user.id) return;
        const data = await metricsService.getArtistRanking(String(user.id));
        setArtistRanking(data.position); // Guardar la posición en el estado
      } catch (err) {
        setArtistRanking(null); // Si falla, no mostrar ranking
      }
    };

    fetchArtistRanking();
  }, [user.id]);

  useEffect(() => {
    if (!player.addStateChangeListener) return;
    const unsubscribe = player.addStateChangeListener((state) => {
      setIsPlaying(state.isPlaying);
      setCurrentSongId(state.currentSongId || null);

      const artistSongIds = popularSongs.map((s) => s.id);
      const isSongFromArtist =
        state.currentSongId && artistSongIds.includes(state.currentSongId);

      setIsArtistQueueActive(!!(!!state.currentSongId && isSongFromArtist));
    });
    const initialState = player.getState?.();
    if (initialState) {
      setIsPlaying(initialState.isPlaying);
      setCurrentSongId(initialState.currentSongId || null);
      const artistSongIds = popularSongs.map((s) => s.id);
      const isSongFromArtist =
        initialState.currentSongId &&
        artistSongIds.includes(initialState.currentSongId);

      setIsArtistQueueActive(
        !!(!!initialState.currentSongId && isSongFromArtist)
      );
    }
    return unsubscribe;
  }, [player, popularSongs]);

  useEffect(() => {
    if (!currentUser) return;
    // Filtrar canciones bloqueadas desde el inicio para originalSongIds
    const availableSongs = popularSongs.filter(song => !isSongBlocked(song, currentUser.country));
    setOriginalSongIds(availableSongs.map((s) => s.id));
  }, [popularSongs, currentUser]);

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
            user={{ ...user, monthly_listeners: monthlyListeners }}
            isOwnProfile={isOwnProfile}
            onSeeMorePress={() => onTabChange("informacion")}
            popularSongs={popularSongs}
            playCountMap={playCountMap}
            artistRanking={artistRanking ?? undefined}
            onFollowPress={onAction}
            currentSongId={currentSongId}
            isPlaying={isPlaying}
            modalState={modalState}
            setModalState={setModalState}
            isLoadingSongs={isLoadingSongs}
          />
        );
      case "informacion":
        return (
          <ArtistInfoSection
            isOwnProfile={isOwnProfile}
            user={{
              ...user,
              monthly_listeners: monthlyListeners,
            }}
            artistRanking={artistRanking ?? undefined}
          />
        );
      default:
        return null;
    }
  };

  const handlePlayPausePress = async () => {
    if (!currentUser) return;
    
    // Filtrar canciones bloqueadas
    const availableSongs = popularSongs.filter(song => !isSongBlocked(song, currentUser.country));
    
    if (availableSongs.length === 0) {
      setToastMessage("No hay canciones disponibles para reproducir de este artista");
      setToastVisible(true);
      return;
    }
    
    const songIds = availableSongs.map((s) => s.id);
    await handlePlayPauseForQueue(player, songIds, isShuffleActive, `artista ${user.username || ''}`.trim());
  };

  const handleShufflePress = async () => {
    if (!currentUser) return;
    
    // Filtrar canciones bloqueadas para shuffle
    const availableSongs = popularSongs.filter(song => !isSongBlocked(song, currentUser.country));
    
    if (availableSongs.length === 0) {
      setToastMessage("No hay canciones disponibles para reproducir de este artista");
      setToastVisible(true);
      return;
    }
    
    const prevShuffle = isShuffleActive;
    const newShuffleState = handleToggleShuffle(prevShuffle, onShuffle);
    setIsShuffleActive(newShuffleState);

    if (prevShuffle && player.getState?.()?.currentSongId) {
      try {
        // Filtrar los originalSongIds también
        const availableOriginalIds = originalSongIds.filter(songId => {
          const song = popularSongs.find(s => s.id === songId);
          return song && !isSongBlocked(song, currentUser.country);
        });
        
        const success = await updateQueueToOriginalOrder(
          player,
          availableOriginalIds,
          `artista ${user.username || ''}`.trim()
        );
        if (!success) {
          throw new Error("Re-order failed");
        }
      } catch (err) {
        console.warn("Re-order operation failed", err);
        setIsShuffleActive(prevShuffle);
        setToastMessage("No se pudo re-ordenar la cola");
        setToastVisible(true);
      }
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
        {monthlyListeners > 0 && (
          <AppText style={styles.monthlyListeners}>
            {monthlyListeners.toLocaleString()} oyentes mensuales
          </AppText>
        )}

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
