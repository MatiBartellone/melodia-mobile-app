import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Animated,
  Share,
  Modal,
  Pressable,
  ImageBackground,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from "expo-router";
import CollectionHeader from "@/components/collections/CollectionHeader";
import TrackItem from "@/components/collections/TrackItem";
import catalogService from "@/services/catalogService";
import { playlistService } from "@/services/playlistService";
import { Collection } from "@/types/collection";
import { Song } from "@/types/song";
import { COLORS } from "@/constants/colors";
import { isSongBlocked } from "@/utils/songValidation";
import { useUser } from "@/context/user-context";
import AppText from "@/components/AppText";
import { Feather, Ionicons } from "@expo/vector-icons";
import CollectionHeaderScheduled from "@/components/collections/CollectionHeaderScheduled";
import SimpleToast from "@/components/toasts/SimpleToast";
import { usePlaylists } from "@/context/playlist-context";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { useLibraryContext } from "@/context/library-context";
import { orchestratorService } from "@/services/orchestratorService";
import { recommendationsService } from "@/services/recommendationsService";
import PlaylistsSlidePanel from "@/components/playlist/PlaylistsSlidePanel";
import CreatePlaylistModal from "@/components/playlist/CreatePlaylistModal";
import ShareSlidePanel from "@/components/ShareSlidePanel";
import * as Clipboard from "expo-clipboard";
import SongOptionsModal from "@/components/modals/SongOptionsModal";
import {
  PauseCircleIconWithImage,
  PlaylistPlayIconWithImage,
} from "@/utils/iconsWithImage";
import notificationsService from "@/services/notificationsService";
// Nota: para el botón Play All de colección, cargamos determinísticamente la cola acá

const METRICS_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/metrics";
const MELODIA_WEB_URL = process.env.EXPO_PUBLIC_MELODIA_WEB_URL || "https://melodia-is2.vercel.app";
const MELODIA_SONG_REDIRECTION_WEB_URL = MELODIA_WEB_URL + "/open/collection/";

export default function CollectionScreen() {
  const router = useRouter();
  const { user } = useUser();
  const params = useLocalSearchParams() as {
    collection_id?: string;
    is_scheduled?: string;
    from?: string;
    track?: string; // Optional track ID
  };
  const collection_id = params.collection_id ?? "";
  const isScheduledString = (params.is_scheduled ?? "false")
    .toString()
    .toLowerCase();
  const isScheduled = isScheduledString === "true";
  const [collection, setCollection] = useState<Collection | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isShuffleActive, setIsShuffleActive] = useState(false);
  const [isPresaved, setIsPresaved] = useState(false);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);

  const { isInLibrary, addToLibrary, removeFromLibrary } = useLibraryContext();
  const inLibrary = isInLibrary(collection_id);

  // Sincronizar isPresaved con inLibrary
  useEffect(() => {
    setIsPresaved(inLibrary);
  }, [inLibrary]);

  const { addLikedSong, removeLikedSong, isLikedSong, refreshLikedSongs, addPlaylist, updatePlaylist } =
    usePlaylists();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [playlistsVisible, setPlaylistsVisible] = useState(false);
  const [slidePanelVisiblePlaylistCreate, setSlidePanelVisiblePlaylistCreate] = useState(false);
  const [shareCurrentSongVisible, setShareCurrentSongVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  const MELODIA_WEB_URL = process.env.EXPO_PUBLIC_MELODIA_WEB_URL || "https://melodia-is2.vercel.app";
  const MELODIA_SONG_REDIRECTION_WEB_URL = MELODIA_WEB_URL + "/open/collection/";

  const handleMorePress = (song: Song) => {
    setSelectedSong(song);
    setIsModalVisible(true);
  };
  const player = usePlayerManager();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSource, setCurrentSource] = useState<string | null>(null);
  const [currentSongId, setCurrentSongId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  // Estados y referencias para el header sticky
  const scrollY = useRef(new Animated.Value(0)).current;
  const [stickyHeaderVisible, setStickyHeaderVisible] = useState(false);
  const HEADER_THRESHOLD = 200; // Altura mínima de scroll para mostrar header sticky
  React.useEffect(() => {
    if (!showToast) return;
    const t = setTimeout(() => setShowToast(false), 1400);
    return () => clearTimeout(t);
  }, [showToast]);

  // Listener para el scroll y el header sticky
  useEffect(() => {
    const listener = scrollY.addListener(({ value }) => {
      const shouldShow = value > HEADER_THRESHOLD;
      if (shouldShow !== stickyHeaderVisible) {
        setStickyHeaderVisible(shouldShow);
      }
    });

    return () => {
      scrollY.removeListener(listener);
    };
  }, [scrollY, stickyHeaderVisible, HEADER_THRESHOLD]);

  useEffect(() => {
    if (!collection_id) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const col = await catalogService.getCollectionById(collection_id);
        if (!mounted) return;
        setCollection(col || null);
      } catch (err) {
        if (!mounted) return;
        setError("No se pudo cargar la colección");
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [collection_id]);

  useEffect(() => {
    if (!collection_id) return;
    let mounted = true;
    setLoadingSongs(true);
    (async () => {
      try {
        const res = await catalogService.listCollectionSongs(collection_id);
        const items: Song[] = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
            ? res.items
            : [];
        if (!mounted) return;
        setSongs(items);
      } catch {
        if (!mounted) return;
        setSongs([]);
      } finally {
        if (!mounted) return;
        setLoadingSongs(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [collection_id]);

  useEffect(() => {
    const updatePlayerState = () => {
      const state = player.getState?.();
      setIsPlaying(state?.isPlaying || false);
      setCurrentSource(state?.currentSource || null);
      setCurrentSongId(state?.currentSongId || null);
    };

    // Escucha los cambios de estado del reproductor
    const removeListener = player.addStateChangeListener?.(updatePlayerState);

    // Actualiza el estado inicial
    updatePlayerState();

    // Limpia el listener al desmontar el componente
    return () => {
      removeListener?.();
    };
  }, [player]);

  const handleBack = () => {
    router.back();
  };

  const handleLikeToggle = async (song: Song) => {
    try {
      const isCurrentlyLiked = isLikedSong(song.id);

      if (isCurrentlyLiked) {
        removeLikedSong(song.id);
      } else {
        addLikedSong(song.id, user);

        // Encolar tarea de métrica de like solo cuando se hace like (no unlike)
        try {
          const taskPayload = {
            endpoint: `${METRICS_URL}/like-song`,
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            payload: {
              user_id: user?.id ?? "",
              song_id: song.id,
              region: user.country || "AR",
            },
            max_attempts: 3,
            timeout: 30,
          };

          console.log("Enqueuing like-song task:", taskPayload);
          await orchestratorService.enqueueTask(taskPayload);
          // Trigger incremental recommendations refresh (non-blocking)
          try {
            recommendationsService.refreshFromActivity({
              user_id: user?.id ?? "",
              event_type: "like",
              item_id: song.id,
            }).catch((e) => console.warn("refreshFromActivity failed:", e));
          } catch (e) {
            console.warn("refreshFromActivity error:", e);
          }
        } catch (metricsError) {
          console.warn("Failed to enqueue like-song metric:", metricsError);
          // No fallar la operación principal si falla la métrica
        }
      }

      // Forzar la actualización del estado global.
      await refreshLikedSongs();
    } catch (error) {
      console.error("Error updating like status:", error);
    }
  };

  const handleGoToRadio = async () => {
    if (!selectedSong) return;
    
    try {
      setIsModalVisible(false);
      
      const source = `radio de ${selectedSong.title}`;
      const currentState = player.getState();
      const isAlreadyPlaying = currentState?.currentSongId === selectedSong.id && currentState?.isPlaying;
      
      // 1. Generar la radio en background
      const radioData = await recommendationsService.createSongRadio(selectedSong.id, 50);
      
      // 2. Configurar la cola dependiendo del estado actual
      if (isAlreadyPlaying) {
        // Si ya está sonando, solo actualizar la cola sin interrumpir
        await player.clearQueueFromCurrent();
        
        for (const songId of radioData.song_ids) {
          await player.addToQueue(songId, source);
        }
        
        // Actualizar el contexto DESPUÉS de cargar la cola para evitar que el backend lo sobrescriba
        player.updateSource(source);
      } else {
        // Si no está sonando, cargar y reproducir
        await player.loadQueue([selectedSong.id], 0, source);
        await player.play();
        
        // Luego agregar el resto de la radio
        if (radioData.song_ids.length > 0) {
          await player.clearQueueFromCurrent();
          
          for (const songId of radioData.song_ids) {
            await player.addToQueue(songId, source);
          }
        }
      }
      
    } catch (error: any) {
      console.error("Error creating song radio:", error);
      setToastMessage(error.message || "Error al crear la radio");
      setShowToast(true);
    }
  };

  const handleCountdownComplete = async () => {
    console.log("Countdown completed, reloading collection data...");

    // Recargar datos de la colección
    try {
      const col = await catalogService.getCollectionById(collection_id);
      setCollection(col || null);

      // También recargar las canciones
      const res = await catalogService.listCollectionSongs(collection_id);
      const items: Song[] = Array.isArray(res)
        ? res
        : Array.isArray(res?.items)
          ? res.items
          : [];
      setSongs(items);

      // Forzar una re-renderización completa navegando a la misma ruta
      // pero sin el parámetro is_scheduled para que se evalúe como publicada
      router.replace({
        pathname: "/(tabs)/collection/[collection_id]",
        params: {
          collection_id: collection_id,
          from: params.from,
          // Omitir is_scheduled para que se re-evalúe basado en el estado actual
        },
      });
    } catch (error) {
      console.error("Error reloading collection after countdown:", error);
    }
  };

  const handlePlayAll = useCallback(async () => {
    if (!collection) return;
    // SIEMPRE obtener la lista fresca de canciones de ESTA colección para evitar usar canciones del álbum anterior por estado viejo
    let allSongs: Song[] = [];
    try {
      const res = await catalogService.listCollectionSongs(collection_id);
      allSongs = Array.isArray(res)
        ? res
        : Array.isArray(res?.items)
          ? res.items
          : [];
    } catch (e) {
      console.warn(
        "CollectionScreen: No se pudieron obtener canciones para Play All",
        e
      );
      setToastMessage("No se pudo cargar la colección");
      setShowToast(true);
      return;
    }

    // Filter out blocked songs
    const availableSongs = allSongs.filter(
      (song) => !isSongBlocked(song, user.country)
    );
    const ids = availableSongs.map((s) => s.id);

    if (ids.length === 0) {
      setToastMessage("No hay canciones disponibles para reproducir");
      setShowToast(true);
      return;
    }

    // Orden final (respetar shuffle si está activo)
    const ordered = isShuffleActive
      ? (() => {
        const a = ids.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      })()
      : ids.slice(); // usar copia para asegurar que no mutamos accidentalmente estado global

    const type = (collection.type || "coleccion").toString().toLowerCase();
    const source = `${type} ${collection.title || ""}`.trim();

    // Implementación simple: reproducir el primer tema y encolar el resto
    try {
      const first = ordered[0];
      const rest = ordered.slice(1);
      if (!first) return;

      // Reproduce el primero (esto arma una cola con ese único tema y hace play)
      await player.playSongById(first, source);

      // Encola el resto manteniendo el mismo contexto
      for (const id of rest) {
        try {
          await player.addToQueue(id, source);
        } catch (e) {
          console.warn("CollectionScreen: enqueue failed", id, e);
        }
      }
      console.log(
        "CollectionScreen: Play All -> playSongById(first) + enqueue(rest)",
        { count: ordered.length, shuffle: isShuffleActive }
      );

      const taskPayload = {
        endpoint: `${METRICS_URL}/play-playlist`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        payload: {
          user_id: user?.id ?? "",
          playlist_id: collection_id,
          region: user.country || "AR",
        },
        max_attempts: 3,
        timeout: 30,
      };

      console.log("Enqueuing play-playlist task:", taskPayload);
      await orchestratorService.enqueueTask(taskPayload);
    } catch (e) {
      console.warn("CollectionScreen: Play All failed", e);
      setToastMessage("No se pudo reproducir la colección");
      setShowToast(true);
    }
  }, [collection, songs, isShuffleActive, player, collection_id]);

  const handlePlayPause = useCallback(async () => {
    if (!collection) return;

    const type = (collection.type || "coleccion").toString().toLowerCase();
    const expectedSource = `${type} ${collection.title || ""}`.trim();

    try {
      // Si no hay nada reproduciéndose o el source no coincide, ejecutar Play All
      if (!currentSource || currentSource !== expectedSource) {
        await handlePlayAll();
        return;
      }

      // Si ya estamos en esta colección, alternar play/pause
      if (isPlaying) {
        await player.pause();
      } else {
        await player.play();
      }
    } catch (error) {
      console.error("Error controlling playback:", error);
      setToastMessage("Error controlando la reproducción");
      setShowToast(true);
    }
  }, [collection, currentSource, isPlaying, player, handlePlayAll]);

  const handleShuffleToggle = useCallback(() => {
    setIsShuffleActive((v) => !v);
    console.log("Shuffle toggle (screen)");
  }, []);

  const handleTrackPress = useCallback(
    async (song: Song, index: number) => {
      if (!collection) return;
      const type = (collection.type || "coleccion").toString().toLowerCase();
      const source = `${type} ${collection.title || ""}`.trim();
      try {
        const state = player.getState?.();
        const currentSource = state?.currentSource || null;
        if (currentSource === source) {
          // Already in this collection context: jump within existing queue
          const queue = state?.queueItems || [];
          const idxInQueue = queue.indexOf(song.id);
          if (idxInQueue >= 0) {
            await player.setCurrent(idxInQueue, 0);
            await player.play();
            return;
          }
          // If not found (edge), fall through to load full collection
        }
        // Filter out blocked songs for the queue
        const availableSongs = songs.filter(
          (s) => !isSongBlocked(s, user.country)
        );
        const songIds = availableSongs.map((s) => s.id);
        const targetIndex = songIds.indexOf(song.id);
        if (targetIndex >= 0) {
          await player.loadQueue(songIds, targetIndex, source);
          await player.play();
        } else {
          await player.loadQueue([song.id], 0, source);
          await player.play();
        }
      } catch (e) {
        console.warn("CollectionScreen: Failed to handle track press", e);
        setToastMessage("No se pudo reproducir la canción");
        setShowToast(true);
      }
    },
    [collection, songs, player]
  );

  // Check if the collection is scheduled either by URL parameter or by collection state
  // FIX: Si la fecha programada ya pasó, considerar como NO programado aunque el estado diga lo contrario
  const isCollectionScheduled = React.useMemo(() => {
    if (isScheduled) return true;

    const stateScheduled = (collection?.state ?? "").toLowerCase() === "programado";
    if (!stateScheduled) return false;

    // Si dice programado, verificar fecha
    if (collection?.scheduled_date) {
      const scheduledTime = new Date(collection.scheduled_date).getTime();
      const now = Date.now();
      if (scheduledTime <= now) {
        return false; // Ya pasó la fecha, mostrar como publicado
      }
    }

    return true;
  }, [isScheduled, collection]);

  const renderHeader = React.useMemo(() => {
    return (
      <View>
        {isCollectionScheduled ? (
          <CollectionHeaderScheduled
            collection={collection}
            onArtistPress={(id) =>
              router.push({
                pathname: "/user/[user_id]",
                params: { user_id: id },
              })
            }
            onBackPress={handleBack}
            onCountdownComplete={handleCountdownComplete}
          />
        ) : (
          <CollectionHeader collection={collection} onBackPress={handleBack} onArtistPress={(id) =>
            router.push({
              pathname: "/user/[user_id]",
              params: { user_id: id },
            })
          } />
        )}

        <View style={styles.tracksHeader}>
          {/* Left: Tracklist preview text */}
          <View style={styles.leftHeader}>
            {isCollectionScheduled && (
              <AppText
                weight="bold"
                style={{ fontSize: 20, color: COLORS.textPrimary }}
              >
                Tracklist preview
              </AppText>
            )}
            {!isCollectionScheduled && (
              <TouchableOpacity
                style={[styles.addBtn, inLibrary && styles.addBtnActive]}
                onPress={async () => {
                  if (isLoadingLibrary) return;

                  setIsLoadingLibrary(true);
                  try {
                    if (!inLibrary) {
                      await addToLibrary(collection_id);
                      setShowToast(true);
                      setToastMessage("Colección agregada a tu biblioteca");
                    } else {
                      await removeFromLibrary(collection_id);
                      setShowToast(true);
                      setToastMessage("Colección eliminada de tu biblioteca");
                    }
                  } catch (error) {
                    console.error("Error toggling library status:", error);
                    setShowToast(true);
                    setToastMessage("Error al actualizar la biblioteca");
                  } finally {
                    setIsLoadingLibrary(false);
                  }
                }}
                accessibilityRole="button"
                disabled={isLoadingLibrary}
              >
                {isLoadingLibrary ? (
                  <ActivityIndicator size="small" color={COLORS.textPrimary} />
                ) : (
                  <Feather
                    name={inLibrary ? "check" : "plus"}
                    size={18}
                    color={inLibrary ? "#fff" : COLORS.textPrimary}
                  />
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Right: si es lanzamiento programado mostrar pre-guardar, si no mantener shuffle+play */}
          {isCollectionScheduled ? (
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={async () => {
                  if (isLoadingLibrary) return;

                  setIsLoadingLibrary(true);
                  try {
                    if (!inLibrary) {
                      await addToLibrary(collection_id);
                      setIsPresaved(true);
                      setShowToast(true);
                      setToastMessage("¡Pre-guardado para lanzamiento!");
                    } else {
                      await removeFromLibrary(collection_id);
                      setIsPresaved(false);
                      setShowToast(true);
                      setToastMessage("Pre-guardado eliminado");
                    }
                  } catch (error) {
                    console.error("Error toggling presave status:", error);
                    setShowToast(true);
                    setToastMessage("Error al actualizar pre-guardado");
                  } finally {
                    setIsLoadingLibrary(false);
                  }
                }}
                style={
                  inLibrary
                    ? styles.presaveBtnOutline
                    : styles.presaveBtnFilled
                }
                accessibilityRole="button"
                disabled={isLoadingLibrary}
              >
                {isLoadingLibrary ? (
                  <ActivityIndicator size="small" color={inLibrary ? COLORS.secondary : "#fff"} />
                ) : (
                  <AppText
                    weight="medium"
                    style={
                      inLibrary
                        ? styles.presaveBtnTextOutline
                        : styles.presaveBtnTextFilled
                    }
                  >
                    {inLibrary ? "Eliminar ×" : "Preguardar +"}
                  </AppText>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={handleShuffleToggle}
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

              <View style={styles.playIconContainer}>
                <TouchableOpacity onPress={handlePlayPause}>
                  {isPlaying &&
                    currentSource ===
                    `${(collection?.type || "coleccion")
                      .toString()
                      .toLowerCase()} ${collection?.title || ""}`.trim() ? (
                    <PauseCircleIconWithImage
                      image={require("@/assets/images/background-auth.jpg")}
                      size={43}
                    />
                  ) : (
                    <PlaylistPlayIconWithImage
                      image={require("@/assets/images/background-auth.jpg")}
                      size={43}
                    />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  }, [
    collection,
    isScheduled,
    isCollectionScheduled,
    isInLibrary,
    isPresaved,
    isShuffleActive,
    isPlaying,
    currentSource,
    currentSongId,
    collection_id,
    router,
    handlePlayPause,
  ]);

  const trackId = params.track ?? null; // Extract the optional track ID

  useEffect(() => {
    if (trackId && songs.length > 0) {
      const trackToPlay = songs.find((song) => song.id === trackId);
      if (trackToPlay) {
        handleTrackPress(trackToPlay, songs.indexOf(trackToPlay));
      }
    }
  }, [trackId, songs]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.skeletonWrapper}>
          <View style={styles.skeletonHeader} />
          <View style={styles.skeletonList}>
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
          </View>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.skeletonWrapper}>
          <View style={styles.skeletonHeader} />
          <View style={styles.skeletonList}>
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
            <View style={styles.skeletonItem} />
          </View>
        </View>

        <Modal visible transparent animationType="fade" onRequestClose={handleBack}>
          <Pressable style={styles.modalOverlay} onPress={handleBack}>
            <Pressable style={styles.modalCard} onPress={() => { }}>
              <View style={styles.modalImageContainer}>
                <ImageBackground
                  source={require("@/assets/images/dark-background.png")}
                  style={styles.modalBg}
                  resizeMode="cover"
                  imageStyle={{ borderRadius: 12 }}
                >
                  <View style={styles.modalContent}>
                    <AppText weight="bold" style={styles.modalTitle}>Parece que hubo un error</AppText>
                    <AppText style={styles.modalText}>Lo sentimos... La colección no está disponible.</AppText>
                    <TouchableOpacity style={styles.modalButton} onPress={handleBack}>
                      <AppText style={styles.modalButtonText}>Volver</AppText>
                    </TouchableOpacity>
                  </View>
                </ImageBackground>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header sticky que aparece al hacer scroll (gradient) */}
      {stickyHeaderVisible && (() => {
        const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient as any);
        return (
          <AnimatedLinearGradient
            colors={[COLORS.background, COLORS.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[
              styles.stickyHeader,
              {
                opacity: scrollY.interpolate({
                  inputRange: [HEADER_THRESHOLD - 50, HEADER_THRESHOLD + 50],
                  outputRange: [0, 1],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          >
            <TouchableOpacity
              style={styles.stickyBackButton}
              onPress={handleBack}
              accessibilityRole="button"
            >
              <Feather
                name="arrow-left"
                size={20}
                color={COLORS.textPrimary}
              />
            </TouchableOpacity>

            <View style={styles.stickyTitleContainer}>
              <AppText
                weight="medium"
                style={styles.stickyTitle}
                numberOfLines={1}
              >
                {collection?.title || ""}
              </AppText>
            </View>

            <View style={styles.stickyPlaceholder} />
          </AnimatedLinearGradient>
        );
      })()}

      <FlatList
        style={{ flex: 1, marginBottom: 100 }}
        data={songs}
        keyExtractor={(t) => t.id}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => {
          const type = (collection?.type || "coleccion").toString().toLowerCase();
          const expectedSource = `${type} ${collection?.title || ""}`.trim();
          const isFromThisCollection = currentSource === expectedSource;
          const isCurrentlyPlaying = isFromThisCollection && currentSongId === item.id;

          const isSongAvailable = !isSongBlocked(item, user.country);
          const shouldEnableOnMore =
            (isCollectionScheduled && item.anticipated && (collection?.state ?? '').toLowerCase() !== 'bloqueado') ||
            (!isCollectionScheduled && isSongAvailable);

          return (
            <TrackItem
              song={item}
              index={index}
              collectionState={(collection?.state ?? '').toLowerCase()}
              onPress={() => handleTrackPress(item, index)}
              onMore={shouldEnableOnMore ? () => handleMorePress(item) : undefined}
              isCurrentlyPlaying={isCurrentlyPlaying}
              isPlaying={isPlaying}
            />
          );
        }}
        ListEmptyComponent={
          loadingSongs ? (
            <ActivityIndicator size="small" color={COLORS.secondary} />
          ) : (
            <View style={styles.empty}>
              <AppText>No hay canciones</AppText>
            </View>
          )
        }
        ListHeaderComponent={
          <>
            {renderHeader}
          </>
        }
        contentContainerStyle={{ paddingBottom: 40 }}
      />
      {/* <View style={{ height: 40 }}></View> */}

      <SimpleToast message={toastMessage} visible={showToast} bottom={150} />

      <SongOptionsModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        song={selectedSong}
        showGoToArtist={true}
        onShare={() => {
          if (!selectedSong) return;
          setIsModalVisible(false);
          setTimeout(() => setShareCurrentSongVisible(true), 300);
        }}
        onLike={async () => {
          if (!selectedSong) return;
          setIsModalVisible(false);
          await handleLikeToggle(selectedSong);
        }}
        onAddToPlaylist={() => {
          if (!selectedSong) return;
          setIsModalVisible(false);
          setTimeout(() => setPlaylistsVisible(true), 300);
        }}
        onAddToQueue={async () => {
          if (!selectedSong) return;
          setIsModalVisible(false);
          try {
            await player.addToQueue(selectedSong.id, `coleccion ${collection?.title || ''}`.trim());
            setToastMessage("Canción agregada a la cola");
            setShowToast(true);
          } catch (e) {
            console.warn("Add to queue failed", e);
            setToastMessage("Error al agregar a la cola");
            setShowToast(true);
          }
        }}
        onGoToArtist={() => {
          if (!selectedSong || !collection?.artists_ids?.[0]) return;
          setIsModalVisible(false);
          router.push({
            pathname: "/user/[user_id]",
            params: { user_id: collection.artists_ids[0] },
          });
        }}
        onGoToRadio={handleGoToRadio}
        isLiked={selectedSong ? isLikedSong(selectedSong.id) : false}
      />

      {!isModalVisible && (
        <PlaylistsSlidePanel
          playlistsVisible={playlistsVisible}
          setSlidePanelPlaylistCreateVisible={setSlidePanelVisiblePlaylistCreate}
          onPlaylistsClose={() => setPlaylistsVisible(false)}
          onPlaylistPress={async (playlist) => {
            if (!selectedSong) return;
            try {
              await playlistService.addSongToPlaylist(playlist.id, selectedSong.id, user);
              const updatedPlaylist = { ...playlist, cant_songs: playlist.cant_songs + 1 };
              setPlaylistsVisible(false);
              setToastMessage("Canción agregada a la playlist");
              setShowToast(true);
              updatePlaylist(updatedPlaylist);
            } catch (error: any) {
              console.error("Error adding song to playlist:", error);
              setToastMessage(error.message || "Error al agregar canción a la playlist");
              setShowToast(true);
            }
          }}
        />
      )}

      {!isModalVisible && (
        <CreatePlaylistModal
          slidePanelVisiblePlaylistCreate={slidePanelVisiblePlaylistCreate}
          setSlidePanelVisiblePlaylistCreate={setSlidePanelVisiblePlaylistCreate}
          newPlaylistName={newPlaylistName}
          setNewPlaylistName={setNewPlaylistName}
          handleCreatePlaylist={async (name: string) => {
            try {
              const newPlaylist = await playlistService.createPlaylist(name);
              addPlaylist(newPlaylist);
              setNewPlaylistName("");
              setToastMessage("Playlist creada exitosamente");
              setShowToast(true);
            } catch (error: any) {
              console.error("Error creando playlist:", error);
              setToastMessage(error.message || "Error al crear playlist");
              setShowToast(true);
            } finally {
              setSlidePanelVisiblePlaylistCreate(false);
            }
          }}
        />
      )}

      {!isModalVisible && (
        <ShareSlidePanel
          visible={shareCurrentSongVisible}
          setSlidePanelVisible={setShareCurrentSongVisible}
          onShareWithFriend={async (friendId: string) => {
            if (!selectedSong || !user) return;
            try {
              await notificationsService.sendNotificationForSharedSong(
                user.id ?? "",
                user.username,
                selectedSong.title || "Canción en Melodía",
                friendId,
                selectedSong.cover_url || null,
                selectedSong.collection_id ?? ""
              );
            } catch (error: any) {
              console.error("Error sharing song with friend:", error);
            }
            setToastMessage("Funcionalidad de compartir con amigos próximamente");
            setShowToast(true);
          }}
          onShareExternally={async () => {
            if (!selectedSong || !user) return;
            const link = MELODIA_SONG_REDIRECTION_WEB_URL + selectedSong.collection_id;
            const songTitle = selectedSong.title || "Canción en Melodía";

            try {
              const result = await Share.share({
                message: `Escuchá esta canción: ${songTitle}\n${link}`,
                title: songTitle
              });

              if (result.action === Share.sharedAction) {
                setToastMessage("Compartida recientemente");
                setShowToast(true);

                const taskPayload = {
                  endpoint: `${METRICS_URL}/share-song`,
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  payload: {
                    user_id: user?.id ?? "",
                    song_id: selectedSong.id,
                    region: user.country || 'AR',
                  },
                  max_attempts: 3,
                  timeout: 30,
                };
                await orchestratorService.enqueueTask(taskPayload);
              }
            } catch (error: any) {
              await Clipboard.setStringAsync(link);
              setToastMessage("Enlace copiado al portapapeles");
              setShowToast(true);
            }
          }}
          onCopyLink={async () => {
            if (!selectedSong) return;
            const link = MELODIA_SONG_REDIRECTION_WEB_URL + selectedSong.collection_id;
            await Clipboard.setStringAsync(link);
            setToastMessage("Enlace copiado al portapapeles");
            setShowToast(true);
          }}
          itemPhotoUrl={selectedSong?.cover_url || null}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0B0B0B"
  },
  skeletonWrapper: {
    width: "100%",
    alignItems: "center",
    paddingTop: 24
  },
  skeletonHeader: {
    width: "43%",
    aspectRatio: 1,
    backgroundColor: "#1E1E1E",
    marginBottom: 12,
    alignSelf: "center",
    marginTop: -20,
    borderRadius: 8
  },
  skeletonList: {
    width: "100%",
    paddingHorizontal: 16,
    marginTop: 12
  },
  skeletonItem: {
    width: "86%",
    height: 48,
    backgroundColor: "#232323",
    borderRadius: 8,
    marginBottom: 20,
    alignSelf: "center"
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20
  },
  modalCard: {
    width: "100%",
    maxWidth: 320,
    height: 240,
    backgroundColor: "transparent",
    padding: 0,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: 'hidden'
  },
  modalImageContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center"
  },
  modalBg: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center"
  },
  modalContent: {
    width: "100%",
    paddingHorizontal: 24,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    marginBottom: 10,
    textAlign: "center",
    paddingHorizontal: 8
  },
  modalText: {
    color: "#ccc",
    textAlign: "center",
    marginBottom: 16,
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 12,
    flexWrap: "wrap"
  },
  modalButton: {
    backgroundColor: "rgba(34, 34, 34, 0.9)",
    paddingVertical: 12,
    paddingHorizontal: 26,
    borderRadius: 8
  },
  modalButtonText: {
    color: COLORS.textPrimary,
    fontWeight: "600"
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    backgroundColor: 'transparent',
    zIndex: 1000,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  stickyBackButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyTitleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginBottom: 10
  },
  stickyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  stickyPlaceholder: {
    width: 40,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
  },
  tracksHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  headerButtons: { flexDirection: "row", alignItems: "center" },
  shuffleBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  playBtn: {
    width: 50,
    height: 50,
    borderRadius: 28,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  empty: { paddingVertical: 20, alignItems: "center" },
  leftHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
  },
  addBtnActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  presaveBtnFilled: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  presaveBtnTextFilled: {
    color: "#fff",
    fontSize: 14,
  },
  presaveBtnOutline: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#6361614b",
    borderWidth: 1,
    borderColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  presaveBtnTextOutline: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  moreBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  playIconContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
});

const modalStyles = StyleSheet.create({
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  modalCover: {
    width: 60,
    height: 60,
    borderRadius: 4,
    marginRight: 12,
  },
  modalInfo: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  modalArtist: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.surface,
    marginVertical: 16,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  modalOptionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 12,
  },
});
