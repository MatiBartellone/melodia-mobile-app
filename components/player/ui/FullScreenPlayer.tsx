import React, { useState, useEffect, useRef, useContext } from "react";
import { View, StyleSheet, TouchableOpacity, Image, Modal, Share } from "react-native";
import { Feather, MaterialCommunityIcons, MaterialIcons, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import SimpleToast from "@/components/toasts/SimpleToast";
import LikeButton from "@/components/buttons/LikeButton";
import RepeatButton from "@/components/buttons/RepeatButton";
import SongOptionsModal from "@/components/modals/SongOptionsModal";

import { usePlayerManager } from "@/hooks/usePlayerManager";
import PlayerContext from "@/context/player-context";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePlaylists } from "@/context/playlist-context";
import PlaylistsSlidePanel from "@/components/playlist/PlaylistsSlidePanel";
import { playlistService } from "@/services/playlistService";
import CreatePlaylistModal from "@/components/playlist/CreatePlaylistModal";
import { RepeatMode } from "@/components/player/core/PlayerManager";
import { useRouter } from "expo-router";
import QueueBottomSheetNew from "./QueueBottomSheetNew";
import ShareSlidePanel from "@/components/ShareSlidePanel";
import * as Clipboard from "expo-clipboard";
import catalogService from "@/services/catalogService";
import { set } from "date-fns";
import notificationsService from "@/services/notificationsService";
import { orchestratorService } from "@/services/orchestratorService";
import { Video, ResizeMode } from 'expo-av';
import usersService from "@/services/usersService";
import playbackService from "@/services/playbackService";
import { useUser } from "@/context/user-context";
import { recommendationsService } from "@/services/recommendationsService";

interface FullScreenPlayerProps {
  visible: boolean;
  onClose: () => void;
  songTitle: string;
  artistName: string;
  coverUrl: string | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  barWidth: number;
  onTogglePlay: () => void;
  onSeekStart: (x: number, width: number) => void;
  onSeekMove: (x: number, width: number) => void;
  onSeekEnd: (x: number, width: number) => void;
  onBarLayout: (width: number) => void;
  onSkipBack: () => void;
  onSkipForward: () => void;
  formatTime: (ms: number) => string;
  setPlaylistsVisible: (visible: boolean) => void;
  playlistsVisible: boolean;
  source?: string | null;
  isSkippingUnavailable?: boolean;
  // Video Props
  hasVideo?: boolean;
}

export default function FullScreenPlayer({
  visible,
  onClose,
  songTitle: initialSongTitle,
  artistName,
  coverUrl,
  isPlaying,
  position,
  duration,
  barWidth,
  onTogglePlay,
  onSeekStart,
  onSeekMove,
  onSeekEnd,
  onBarLayout,
  onSkipBack,
  onSkipForward,
  formatTime,
  setPlaylistsVisible,
  playlistsVisible,
  source,
  isSkippingUnavailable = false,
  hasVideo = false,
}: FullScreenPlayerProps) {
  const { user: currentUser } = useUser();
  const { isVideoMode, setIsVideoMode } = useContext(PlayerContext);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const insets = useSafeAreaInsets();
  const newPlayer = usePlayerManager();
  const [queueOpen, setQueueOpen] = React.useState(false);
  const { addPlaylist, updatePlaylist } = usePlaylists();
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('none');
  const [currentSongArtistIds, setCurrentSongArtistIds] = useState<string[] | null>(null);
  const [currentSongArtistNames, setCurrentSongArtistNames] = useState<string[] | null>(null);
  const router = useRouter();

  const progress = duration > 0 ? position / duration : 0;
  const state = newPlayer.getState();
  const { likedSongPressed } = usePlaylists();
  const [slidePanelVisiblePlaylistCreate, setSlidePanelVisiblePlaylistCreate] = useState(false);
  const [shareCurrentSongVisible, setShareCurrentSongVisible] = useState(false);
  const [optionsMenuVisible, setOptionsMenuVisible] = useState(false);
  const [autoplayEnabled, setAutoplayEnabled] = useState(false);
  const [currentAlbumId, setCurrentAlbumId] = useState<string | null>(null);
  const [currentCollectionId, setCurrentCollectionId] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const MELODIA_WEB_URL = process.env.EXPO_PUBLIC_MELODIA_WEB_URL || "https://melodia-is2.vercel.app";
  const MELODIA_SONG_REDIRECTION_WEB_URL = MELODIA_WEB_URL + "/open/collection/";
  const METRICS_URL = process.env.EXPO_PUBLIC_API_GATEWAY_URL + '/metrics';

  // Listen to player state changes to update repeat mode
  useEffect(() => {
    if (newPlayer.addStateChangeListener) {
      const unsubscribe = newPlayer.addStateChangeListener((playerState) => {
        setRepeatMode(playerState.repeatMode);
      });

      // Set initial state
      const currentState = newPlayer.getState();
      if (currentState) {
        setRepeatMode(currentState.repeatMode);
      }

      return unsubscribe;
    }
  }, [newPlayer]);

  // Listen to metadata changes to get artist IDs and names
  useEffect(() => {
    if (newPlayer.addMetadataChangeListener) {
      const unsubscribe = newPlayer.addMetadataChangeListener((metadata) => {
        setCurrentSongArtistIds(metadata.artistIds);
        setCurrentSongArtistNames(metadata.artistNames);
      });

      // Set initial state from current metadata
      const currentMetadata = newPlayer.getMetadata();
      if (currentMetadata) {
        setCurrentSongArtistIds(currentMetadata.artistIds);
        setCurrentSongArtistNames(currentMetadata.artistNames);
      }

      return unsubscribe;
    }
  }, [newPlayer]);

  // Fetch album ID when song changes
  useEffect(() => {
    const fetchAlbumId = async () => {
      if (state?.currentSongId) {
        try {
          const song = await catalogService.getSongById(state.currentSongId);
          setCurrentAlbumId(song.collection_id || null);
        } catch (error) {
          console.error("Error fetching album ID:", error);
          setCurrentAlbumId(null);
        }
      }
    };
    fetchAlbumId();
  }, [state?.currentSongId]);

  // Handle user seek
  const handleManualSeek = async (x: number, width: number) => {
    onSeekEnd(x, width);
    // Video seek is handled by parent (PlayerBar) via onSeekEnd -> newPlayer.setPosition
  };

  const handleClose = () => {
    onClose();
  };
  const showToast = (message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => {
      setToastVisible(false);
    }, 1500);
  }

  const handleShareSongCopyLink = async () => {
    if (!state?.currentSongId || !currentCollectionId) return;
    const link = MELODIA_SONG_REDIRECTION_WEB_URL + currentCollectionId;
    await Clipboard.setStringAsync(link);
    showToast("Enlace copiado al portapapeles: " + link);//CHECAR

  };

  const handleShareSongOnExternalApp = async () => {
    if (!state?.currentSongId || !currentCollectionId || !currentUser) return;
    const link = MELODIA_SONG_REDIRECTION_WEB_URL + currentCollectionId;
    const songTitle = state?.metadata?.title || "Canción en Melodía";

    try {
      const result = await Share.share({
        message: `Escuchá esta canción: ${songTitle}\n${link}`,
        title: songTitle
      });

      if (result.action === Share.sharedAction) {
        showToast("Compartida recientemente");

        // Enviar métrica de compartir canción
        const taskPayload = {
          endpoint: `${METRICS_URL}/share-song`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          payload: {
            user_id: currentUser.id,
            song_id: state.currentSongId,
            region: currentUser.country || 'AR',
          },
          max_attempts: 3,
          timeout: 30,
        };
        await orchestratorService.enqueueTask(taskPayload);
      } else if (result.action === Share.dismissedAction) {
        console.log("Share dismissed");
      }
    } catch (error: any) {
      await Clipboard.setStringAsync(link);
      showToast("Enlace copiado al portapapeles");
    }
  };

  const handleShareSong = async () => {
    if (!state?.currentSongId) return;
    const collectionId = (await catalogService.getSongById(state?.currentSongId ?? "")).collection_id;
    setCurrentCollectionId(collectionId);
    setShareCurrentSongVisible(true);
  };


  const handleShareWithFriend = async (friendId: string) => {
    if (!currentUser || !state?.currentSongId || !currentCollectionId) return;
    try {
      await notificationsService.sendNotificationForSharedSong(
        currentUser.id ?? "",
        currentUser.username,
        state?.metadata?.title || "Canción en Melodía",
        friendId,
        state?.metadata?.coverUrl || null,
        currentCollectionId
      );
      showToast("Canción compartida con éxito");
    } catch (error: any) {
      showToast(error.message || "Error al compartir la canción");
    }
  }

  const handleSpecificArtistPress = (artistIndex: number) => {
    if (!currentSongArtistIds || artistIndex >= currentSongArtistIds.length) {
      return;
    }

    const artistId = currentSongArtistIds[artistIndex];
    if (!artistId) {
      return;
    }

    // Close the full screen player first
    handleClose();

    // Navigate to specific artist profile
    router.push({
      pathname: "/user/[user_id]",
      params: { user_id: artistId }
    });
  };

  const renderArtistNames = () => {
    if (isSkippingUnavailable) {
      return (
        <AppText style={styles.artistName} numberOfLines={1}>
          Saltando canción no disponible
        </AppText>
      );
    }

    if (!currentSongArtistNames || currentSongArtistNames.length === 0) {
      return (
        <AppText weight="bold" style={styles.artistName} numberOfLines={1}>
          {artistName}
        </AppText>
      );
    }

    // For single artist
    if (currentSongArtistNames.length === 1) {
      return (
        <TouchableOpacity
          onPress={() => handleSpecificArtistPress(0)} // Llama al método con el índice 0
          style={styles.individualArtistTouchable}
        >
          <AppText
            weight="medium"
            style={[
              styles.artistName,
              currentSongArtistIds && currentSongArtistIds.length > 0 && styles.artistNameClickable,
            ]}
            numberOfLines={1}
          >
            {currentSongArtistNames[0]}
          </AppText>
        </TouchableOpacity>
      );
    }

    // For multiple artists, render each as clickable
    return (
      <View style={styles.multipleArtistsContainer}>
        {currentSongArtistNames.map((artistName, index) => (
          <View key={index} style={styles.artistItemContainer}>
            <TouchableOpacity
              onPress={() => handleSpecificArtistPress(index)}
              style={styles.individualArtistTouchable}
            >
              <AppText weight="medium" style={[
                styles.artistName,
                styles.artistNameClickable
              ]} numberOfLines={1}>
                {artistName}
              </AppText>
            </TouchableOpacity>
            {index < currentSongArtistNames.length - 1 && (
              <AppText weight="medium" style={styles.artistSeparator}>, </AppText>
            )}
          </View>
        ))}
      </View>
    );
  };

  const handleCreatePlaylist = async (newPlaylistName: string) => {
    try {
      const newPlaylist = await playlistService.createPlaylist(newPlaylistName);
      addPlaylist(newPlaylist);
      setNewPlaylistName("");
    } catch (error: any) {
      console.error("Error creando playlist:", error);
      setToastMessage(error.message || "Error al crear playlist");
      setToastVisible(true);
      setTimeout(() => {
        setToastVisible(false);
      }, 1500);
    }
    finally {
      setSlidePanelVisiblePlaylistCreate(false);
    }
  };

  const handleGoToRadio = async () => {
    if (!state?.currentSongId) return;

    try {
      setOptionsMenuVisible(false);

      const songTitle = state.metadata?.title || initialSongTitle;
      const source = `radio de ${songTitle}`;
      const currentState = newPlayer.getState();
      const isAlreadyPlaying = currentState?.currentSongId === state.currentSongId && currentState?.isPlaying;

      // 1. Generar la radio en background
      const radioData = await recommendationsService.createSongRadio(state.currentSongId, 50);

      // 2. Configurar la cola dependiendo del estado actual
      if (isAlreadyPlaying) {
        // Si ya está sonando, solo actualizar la cola sin interrumpir
        await newPlayer.clearQueueFromCurrent();

        for (const songId of radioData.song_ids) {
          await newPlayer.addToQueue(songId, source);
        }

        // Actualizar el contexto DESPUÉS de cargar la cola para evitar que el backend lo sobrescriba
        newPlayer.updateSource(source);
      } else {
        // Si no está sonando, cargar y reproducir
        await newPlayer.loadQueue([state.currentSongId], 0, source);
        await newPlayer.play();

        // Luego agregar el resto de la radio
        if (radioData.song_ids.length > 0) {
          await newPlayer.clearQueueFromCurrent();

          for (const songId of radioData.song_ids) {
            await newPlayer.addToQueue(songId, source);
          }
        }
      }

      handleClose();

    } catch (error: any) {
      console.error("Error creating song radio:", error);
      setToastMessage(error.message || "Error al crear la radio");
      setToastVisible(true);
      setTimeout(() => {
        setToastVisible(false);
      }, 1500);
    }
  };


  return (
    <View
      style={[
        styles.container,
        StyleSheet.absoluteFill,
        {
          opacity: visible ? 1 : 0,
          zIndex: visible ? 100 : -1
        }
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <LinearGradient
        colors={["#0B0B0B", "#1a0b2e", "#6024C0"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.container}
      >
        <SimpleToast visible={toastVisible} message={toastMessage} bottom={insets.bottom + 16} />

        {/* Header con controles */}
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <TouchableOpacity onPress={handleClose} style={styles.headerButton}>
            <Feather name="chevron-down" size={28} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            {(() => {
              const s = source?.trim();
              if (!s) {
                return (
                  <AppText style={styles.headerTitle}>REPRODUCIENDO</AppText>
                );
              }
              // Parse "categoria nombre..." -> categoria upper, nombre en su forma original
              const [first, ...rest] = s.split(' ');
              const category = (first || '').toUpperCase();
              const allowed = ['ARTISTA', 'PLAYLIST', 'COLECCION', 'ALBUM', 'BUSCADOR', 'RADIO'];
              let categoryUpper = allowed.includes(category) ? category : category;
              let sourceName = rest.join(' ').trim();

              if (category === 'AUTO') {
                categoryUpper = '';
                sourceName = 'Auto Play';
              }

              return (
                <View style={styles.headerTexts}>
                  <AppText style={styles.headerTitle}>{`REPRODUCIENDO DESDE ${categoryUpper}`}</AppText>
                  {sourceName ? (
                    <AppText weight="medium" style={styles.headerSubtitle}>{sourceName}</AppText>
                  ) : null}
                </View>
              );
            })()}
          </View>
          <TouchableOpacity style={styles.headerButton} onPress={async () => {
            try {
              const data = await usersService.getUserPreferenceAutoplay();
              if (data && data.autoplay !== undefined) {
                setAutoplayEnabled(data.autoplay);
              }
            } catch (error) {
              console.error("Error fetching autoplay preference:", error);
            }
            setOptionsMenuVisible(true);
          }}>
            <Feather name="more-horizontal" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Contenido principal */}
        <View style={styles.content}>
          {/* Cover de la canción */}
          <View style={[styles.coverContainer, isVideoMode && styles.coverContainerVideoMode]}>
            {/* Audio Mode: Show Artwork */}
            {!isVideoMode && (
              <View style={styles.artworkWrapper}>
                <Image
                  source={
                    coverUrl
                      ? { uri: coverUrl }
                      : require("@/assets/images/melodia-logo-white.png")
                  }
                  style={styles.cover}
                />
              </View>
            )}
            {/* Video Mode: Show Nothing (Video is rendered by PlayerBar behind/above) */}
          </View>

          {/* Video Toggle Button */}
          {hasVideo && (
            <TouchableOpacity
              style={styles.videoToggleButton}
              onPress={() => setIsVideoMode(!isVideoMode)}
            >
              <AppText style={styles.videoToggleText}>
                {isVideoMode ? "Cambiar a audio" : "Cambiar a video"}
              </AppText>
            </TouchableOpacity>
          )}

          {/* Información de la canción */}
          <View style={styles.songInfo}>
            <View style={styles.songTextContainer}>
              <AppText weight="bold" style={styles.songTitle} numberOfLines={2}>
                {isSkippingUnavailable ? "Buscando canción disponible..." : initialSongTitle}
              </AppText>
              <View style={styles.artistTouchable}>
                {renderArtistNames()}
              </View>
            </View>
            <View style={styles.likeButton}>
              <LikeButton
                songId={state?.currentSongId ?? ""}
                size={24}
                color={COLORS.textPrimary}
                onPress={() => {
                  likedSongPressed(currentUser, state?.currentSongId ?? "");
                }}
              />
            </View>
          </View>

          {/* Contenedor de barra de progreso y controles */}
          <View style={styles.playerControlsContainer}>
            {/* Barra de progreso */}
            <View style={styles.progressSection}>
              <View
                style={styles.progressBarContainer}
                onLayout={(e) => onBarLayout(e.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(evt) =>
                  onSeekStart(evt.nativeEvent.locationX, barWidth)
                }
                onResponderMove={(evt) =>
                  onSeekMove(evt.nativeEvent.locationX, barWidth)
                }
                onResponderRelease={(evt) =>
                  handleManualSeek(evt.nativeEvent.locationX, barWidth)
                }
              >
                <View style={styles.progressBarBackground}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${Math.max(0, Math.min(100, progress * 100))}%`,
                      },
                    ]}
                  />
                  {/* Thumb/punto indicador */}
                  <View
                    style={[
                      styles.progressThumb,
                      {
                        left: `${Math.max(0, Math.min(100, progress * 100))}%`,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Tiempos */}
              <View style={styles.timeContainer}>
                <AppText weight="medium" style={styles.timeText}>
                  {formatTime(position)}
                </AppText>
                <AppText weight="medium" style={styles.timeText}>
                  {formatTime(duration)}
                </AppText>
              </View>
            </View>

            {/* Controles de reproducción principales */}
            <View style={styles.controls}>
              <TouchableOpacity
                onPress={async () => {
                  console.log("FullScreenPlayer: prev button pressed");
                  try {
                    await newPlayer.prev();
                    console.log(
                      "FullScreenPlayer: prev completed successfully"
                    );
                  } catch (e) {
                    console.warn("FullScreenPlayer: prev failed:", e);
                  }
                }}
                style={styles.controlButton}
              >
                <MaterialCommunityIcons name="skip-previous" size={44} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onTogglePlay}
                style={styles.playButton}
              >
                <MaterialCommunityIcons name={isPlaying ? "pause" : "play"} size={44} color="#6024C0" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={async () => {
                  console.log("FullScreenPlayer: next button pressed");
                  try {
                    // Check if we're at the last song before attempting next
                    const currentState = newPlayer.getState();
                    const isAtEnd = currentState?.currentIndex !== null &&
                      currentState?.queueItems &&
                      currentState.currentIndex >= currentState.queueItems.length - 1;

                    await newPlayer.next();
                    console.log("FullScreenPlayer: next completed successfully");
                  } catch (e: any) {
                    console.warn("FullScreenPlayer: next failed:", e);
                    // Convert error to string for robust checking
                    const errorStr = String(e?.message || e || '');
                    // Show toast when at end of queue (404 means no next item)
                    if (e?.status === 404 ||
                      errorStr.includes('end of queue') ||
                      errorStr.includes('No next') ||
                      errorStr.includes('404')) {
                      showToast("Estás al final de la cola. ¡Probá Autoplay para escuchar sin parar!");
                    } else {
                      // Fallback: check if we're at the end of the queue
                      const currentState = newPlayer.getState();
                      if (currentState?.currentIndex !== null &&
                        currentState?.queueItems &&
                        currentState.currentIndex >= currentState.queueItems.length - 1) {
                        showToast("Estás al final de la cola. ¡Probá Autoplay para escuchar sin parar!");
                      }
                    }
                  }
                }}
                style={styles.controlButton}
              >
                <MaterialCommunityIcons name="skip-next" size={44} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Repeat button */}
        <RepeatButton
          repeatMode={repeatMode}
          onToggle={() => {
            newPlayer.toggleRepeatMode();
          }}
          size={22}
          style={[styles.repeatButton, { bottom: 56 + insets.bottom, transform: [{ scale: 1.2 }] }]}
        />

        {/* Queue button */}
        <TouchableOpacity
          style={[styles.queueButton, { bottom: 16 + insets.bottom, transform: [{ scale: 1.2 }] }]}
          onPress={() => setQueueOpen(true)}
        >
          <View style={styles.queueIconContainer}>
            <View style={styles.queueOvalHollow} />
            <View style={styles.queueBars}>
              <View style={styles.queueBar} />
              <View style={[styles.queueBar, { marginTop: 3 }]} />
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shareButton, { bottom: 62 + insets.bottom, transform: [{ scale: 1.2 }] }]}
          onPress={handleShareSong}
        >
          <Feather name="share" size={22} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.playlistButton, { bottom: 16 + insets.bottom, transform: [{ scale: 1.2 }] }]}
          onPress={() => { setPlaylistsVisible(true); setSlidePanelVisiblePlaylistCreate(false); }}
        >
          <MaterialIcons name="playlist-add" size={22} color="#fff" />
        </TouchableOpacity>


      </LinearGradient>
      <PlaylistsSlidePanel
        playlistsVisible={playlistsVisible}
        onPlaylistsClose={() => {
          setPlaylistsVisible(false);
          setSlidePanelVisiblePlaylistCreate(false);
        }}
        setSlidePanelPlaylistCreateVisible={setSlidePanelVisiblePlaylistCreate}
        onPlaylistPress={async (playlist) => {
          try {
            await playlistService.addSongToPlaylist(playlist.id, state?.currentSongId ?? "", currentUser);
            const updatedPlaylist = { ...playlist, cant_songs: playlist.cant_songs + 1 };
            setToastMessage("Canción agregada a playlist");
            setToastVisible(true);
            setTimeout(() => {
              setToastVisible(false);
              updatePlaylist(updatedPlaylist);
            }, 1500);
          } catch (e: any) {
            setToastMessage(e.message || "Error al agregar canción a playlist");
            setToastVisible(true);
            setTimeout(() => {
              setToastVisible(false);
            }, 1500);
          }
        }}
      />
      <ShareSlidePanel
        visible={shareCurrentSongVisible}
        setSlidePanelVisible={setShareCurrentSongVisible}
        onCopyLink={handleShareSongCopyLink}
        onShareExternally={handleShareSongOnExternalApp}
        onShareWithFriend={handleShareWithFriend}
        itemPhotoUrl={state?.metadata?.coverUrl || null}
      />
      <CreatePlaylistModal
        slidePanelVisiblePlaylistCreate={slidePanelVisiblePlaylistCreate}
        setSlidePanelVisiblePlaylistCreate={setSlidePanelVisiblePlaylistCreate}
        newPlaylistName={newPlaylistName}
        setNewPlaylistName={setNewPlaylistName}
        handleCreatePlaylist={handleCreatePlaylist}
      />

      {/* New Queue Bottom Sheet */}
      <QueueBottomSheetNew
        isVisible={queueOpen}
        onClose={() => setQueueOpen(false)}
      />

      <SongOptionsModal
        visible={optionsMenuVisible}
        onClose={() => setOptionsMenuVisible(false)}
        song={state?.currentSongId ? {
          id: state.currentSongId,
          title: state.metadata?.title || initialSongTitle,
          artists_names: currentSongArtistNames || [artistName],
          cover_url: state.metadata?.coverUrl || coverUrl,
        } as any : null}
        onGoToArtist={() => {
          setOptionsMenuVisible(false);
          if (currentSongArtistIds && currentSongArtistIds.length > 0) {
            handleSpecificArtistPress(0);
          }
        }}
        onGoToAlbum={currentAlbumId ? () => {
          setOptionsMenuVisible(false);
          handleClose();
          router.push({
            pathname: "/collection/[collection_id]",
            params: { collection_id: currentAlbumId }
          });
        } : undefined}
        onGoToRadio={handleGoToRadio}
        autoplayEnabled={autoplayEnabled}
        onToggleAutoplay={async () => {
          const newState = !autoplayEnabled;
          setAutoplayEnabled(newState);
          await usersService.patchUserPreferenceAutoplay();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  headerButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 11,
    color: "#b3b3b3",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  headerTexts: {
    alignItems: 'center',
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: "#e6e6e6",
    textTransform: 'none',
  },
  content: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  coverContainer: {
    marginTop: 20,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    height: 350, // Fixed height container
  },
  artworkWrapper: {
    width: 330,
    height: 330,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
    position: 'relative',
  },
  cover: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  songInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    width: "98%",
    marginTop: 24,
  },
  playerControlsContainer: {
    width: "96%",
    alignItems: "center",
    paddingBottom: 16,
  },
  songTextContainer: {
    flex: 1,
    alignItems: "flex-start",
  },
  songTitle: {
    fontSize: 22,
    color: "#fff",
    marginBottom: 6,
  },
  artistName: {
    fontSize: 14,
    color: "#b3b3b3",
  },
  artistTouchable: {
    alignSelf: "flex-start",
    borderRadius: 4,
  },
  artistNameClickable: {
    color: "#fff",
    // textDecorationLine: "underline",
  },
  likeButton: {
    padding: 4,
    marginLeft: 16,
    marginTop: 10,
  },
  progressSection: {
    width: "100%",
    marginTop: 24,
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 40,
    justifyContent: "center",
    paddingVertical: 16,
  },
  progressBarBackground: {
    height: 4,
    backgroundColor: "#4f4f4f",
    borderRadius: 2,
    position: "relative",
    overflow: "visible",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: "#fff",
  },
  progressThumb: {
    position: "absolute",
    top: -3.5,
    width: 12,
    height: 12,
    borderRadius: 8,
    backgroundColor: "#fff",
    transform: [{ translateX: -8 }],
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  timeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  timeText: {
    fontSize: 11,
    color: "#b3b3b3",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    maxWidth: 200,
    marginTop: -8,
    marginBottom: 16,
  },
  controlButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginHorizontal: 30,
  },
  queueButton: {
    position: "absolute",
    right: 20,
    bottom: 16,
    padding: 12,
  },
  repeatButton: {
    position: "absolute",
    right: 20,
    bottom: 56,
    padding: 12,
  },
  playlistButton: {
    position: "absolute",
    left: 20,
    bottom: 16,
    padding: 12,
  },
  shareButton: {
    position: "absolute",
    left: 20,
    bottom: 64,
    padding: 12,
  },
  queueIconContainer: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  queueOvalHollow: {
    position: "absolute",
    top: 6,
    width: 14,
    height: 6,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "#fff",
    backgroundColor: "transparent",
  },
  queueBars: {
    position: "absolute",
    bottom: 4,
    width: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  queueBar: {
    width: 12,
    height: 1.5,
    backgroundColor: "#fff",
    borderRadius: 1,
  },
  multipleArtistsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  artistItemContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  individualArtistTouchable: {
    paddingVertical: 2,
    paddingHorizontal: 1,
    borderRadius: 2,
  },
  artistSeparator: {
    fontSize: 14,
    color: "#b3b3b3",
  },
  // Added styles for video toggle button and cover container video mode which were missing in user provided styles but needed for JSX
  videoToggleButton: {
    marginTop: 10,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20,
    zIndex: 10,
  },
  videoToggleText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  coverContainerVideoMode: {
    height: 250, // Adjusted height for Video Mode (approx 16:9)
    marginTop: 60, // Push it down a bit
    marginBottom: 40,
  },
});
