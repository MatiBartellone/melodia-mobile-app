import React, { useEffect, useRef, useState, useCallback, useContext } from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity, ActivityIndicator, Linking, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { usePlayerManager } from '@/hooks/usePlayerManager';
import PlayerContext from '@/context/player-context';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "@/constants/colors";
import { Skeleton } from "moti/skeleton";
import { Video, ResizeMode } from 'expo-av';
import playbackService from "@/services/playbackService";
import FullScreenPlayer from "./FullScreenPlayer";
import AppText from "@/components/AppText";

const HARD_CODED_SONG_ID = "68e168a2d0e30f33747725ec";
const HARD_CODED_COLLECTION_ID = "68e1689cd0e30f33747725eb";

export default function PlayerBar() {
  const insets = useSafeAreaInsets();
  const newPlayer = usePlayerManager();
  const { isVideoMode, setIsVideoMode } = useContext(PlayerContext);
  const PLAYER_BAR_HEIGHT = 56;
  const TAB_BAR_HEIGHT = 48; // Altura aproximada de la TabBar
  // place player above the TabBar, not flush with bottom
  const bottomOffset = (insets.bottom || 0) + TAB_BAR_HEIGHT + 8;
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(1);
  const [barWidth, setBarWidth] = useState(0);
  const barLeftRef = useRef(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [thumbActive, setThumbActive] = useState(false);
  const isSeekingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const latestPosRef = useRef<number>(0);
  const router = useRouter();
  const [modalVisible, setModalVisible] = useState(false);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [songTitle, setSongTitle] = useState<string | null>(null);
  const [artistName, setArtistName] = useState("");
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false); // Simplified - new system handles loading internally
  const [isSkippingUnavailable, setIsSkippingUnavailable] = useState(false);
  const [isLoadingNewSong, setIsLoadingNewSong] = useState(false);
  const soundRef = useRef<any>(null);
  const [usingNewSystem, setUsingNewSystem] = useState(true); // Always true now
  const [playlistsVisible, setPlaylistsVisible] = useState<boolean>(false);
  
  // Video State
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const videoRef = useRef<Video>(null);
  const [videoStatus, setVideoStatus] = useState<any>({});

  // Fetch Video URL
  useEffect(() => {
    let active = true;
    const currentSongId = newPlayer.getState()?.currentSongId;
    
    const fetchVideo = async () => {
      if (!currentSongId) {
        if (active) setVideoUrl(null);
        return;
      }
      
      // Don't reset video mode here, let it persist globally
      // if (active) setIsVideoMode(false);

      try {
        const video = await playbackService.getSongVideo(currentSongId);
        if (active) {
            if (video && video.playback) {
                setVideoUrl(video.playback);
            } else {
                setVideoUrl(null);
            }
        }
      } catch (error) {
        console.warn("Failed to fetch video", error);
        if (active) setVideoUrl(null);
      }
    };

    fetchVideo();
    return () => { active = false; };
  }, [newPlayer.getState()?.currentSongId]);

  // Sync Video Position
  useEffect(() => {
    const syncVideo = async () => {
        if (videoRef.current && videoUrl && isPlaying) {
            try {
                const status = await videoRef.current.getStatusAsync();
                if (status.isLoaded) {
                    const videoPos = status.positionMillis;
                    const diff = Math.abs(videoPos - position);
                    if (diff > 500) {
                        await videoRef.current.setPositionAsync(position);
                    }
                }
            } catch (e) {
                // ignore
            }
        }
    };
    
    if (isPlaying && videoUrl) {
        syncVideo();
    }
  }, [position, isPlaying, videoUrl]);

  // Play/Pause Video
  useEffect(() => {
    if (videoRef.current && videoUrl) {
      if (isPlaying) {
        videoRef.current.playAsync();
      } else {
        videoRef.current.pauseAsync();
      }
    }
  }, [isPlaying, videoUrl]);

  useEffect(() => {
    let mounted = true;
    console.log("PlayerBar: mounted - using new PlayerManager system");
    console.log("PlayerBar: New player ready:", newPlayer.isReady);

    // Always use new system - legacy is removed
    setUsingNewSystem(true);
    setLoading(false);

    let newMetaRem: (() => void) | undefined;
    let newStateRem: (() => void) | undefined;

    if (newPlayer.isReady && newPlayer.addMetadataChangeListener && newPlayer.addStateChangeListener) {
      // Use new system exclusively
      console.log("PlayerBar: Setting up new system listeners");
      
      const state = newPlayer.getState();
      const metadata = newPlayer.getMetadata();
      
      // Initialize from new system state
      if (state) {
        setPosition(state.positionMs ?? 0);
        setDuration(state.durationMs ?? 1);
        setIsPlaying(state.isPlaying ?? false);
      }
      
      if (metadata) {
        setSongTitle(metadata.title ?? 'Título');
        setArtistName(metadata.artist ?? '');
        setCoverUrl(metadata.coverUrl ?? null);
      }

      // Subscribe to new system changes
      newMetaRem = newPlayer.addMetadataChangeListener((meta) => {
        if (!meta || !mounted) return;
        console.log('PlayerBar: new system metadata listener got', meta);
        setSongTitle(meta.title ?? 'Título');
        setArtistName(meta.artist ?? '');
        setCoverUrl(meta.coverUrl ?? null);
      });

      newStateRem = newPlayer.addStateChangeListener((state) => {
        if (!state || !mounted) return;
        if (!isSeekingRef.current) setPosition(state.positionMs ?? 0);
        setDuration(state.durationMs ?? 1);
        setIsPlaying(state.isPlaying ?? false);
        setIsSkippingUnavailable(state.isSkippingUnavailable ?? false);
        
        // Detectar cuando una nueva canción está cargando
        const hasCurrentSong = !!state.currentSongId;
        const isLoaded = state.isLoaded;
        setIsLoadingNewSong(hasCurrentSong && !isLoaded && !state.isSkippingUnavailable);
      });
    } else {
      console.log("PlayerBar: New player not ready yet, waiting...");
    }

    return () => {
      mounted = false;
      console.log("PlayerBar: unmounted, cleaning up listeners");
      newMetaRem?.();
      newStateRem?.();
      soundRef.current = null;
    };
  }, [newPlayer.isReady, newPlayer.playerManager]); // Depend on new player state

  const togglePlay = async () => {
    try {
      // Always use new system - legacy removed
      console.log("PlayerBar: togglePlay using new system");
      if (!newPlayer.isReady) {
        console.warn("PlayerBar: New player not ready for togglePlay");
        return;
      }
      
      const state = newPlayer.getState();
      if (!state) {
        console.warn("PlayerBar: No state available from new player");
        return;
      }
      
      if (state.isPlaying) {
        await newPlayer.pause();
      } else {
        await newPlayer.play();
      }
    } catch (error) {
      console.warn('PlayerBar: togglePlay failed:', error);
    }
  };

  const progress = duration > 0 ? position / duration : 0;

  const formatMs = (ms: number) => {
    if (!ms || ms <= 0) return "0:00";
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const handleOpen = useCallback(() => {
    if (!playbackUrl) return;
    Linking.openURL(playbackUrl).catch((err) => console.warn("Linking.openURL failed:", err));
  }, [playbackUrl]);

  const openModal = () => {
    console.log('PlayerBar: openModal called');
    setPlaylistsVisible(false);
    setModalVisible(true);
  };
  const closeModal = () => {
    console.log('PlayerBar: closeModal called');
    setModalVisible(false);
  };

  // Funciones para el modal (FullScreenPlayer)
  // now accept pageX (absolute), compute local x using measured left
  const handleSeekStart = (pageX: number) => {
    const x = pageX - (barLeftRef.current || 0);
    const width = Math.max(1, barWidth);
    const ratio = Math.max(0, Math.min(1, x / width));
    const ms = Math.floor(ratio * duration);
    setIsSeeking(true);
    isSeekingRef.current = true;
    latestPosRef.current = ms;
    // schedule a frame to update UI
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(() => {
        setPosition(latestPosRef.current);
        rafRef.current = null;
      });
    }
  };

  const handleSeekMove = (pageX: number) => {
    const x = pageX - (barLeftRef.current || 0);
    const width = Math.max(1, barWidth);
    const ratio = Math.max(0, Math.min(1, x / width));
    const ms = Math.floor(ratio * duration);
    latestPosRef.current = ms;
    // throttle updates to RAF
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(() => {
        setPosition(latestPosRef.current);
        rafRef.current = null;
      });
    }
  };

  const handleSeekEnd = async (pageX: number) => {
    const x = pageX - (barLeftRef.current || 0);
    const width = Math.max(1, barWidth);
    const ratio = Math.max(0, Math.min(1, x / width));
    const ms = Math.floor(ratio * duration);
    setIsSeeking(false);
    isSeekingRef.current = false;
    // cancel pending RAF and flush
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPosition(ms);
    
    try {
      // Sync Video if available
      if (videoRef.current && videoUrl) {
        try {
            await videoRef.current.setPositionAsync(ms, { toleranceMillisBefore: 100, toleranceMillisAfter: 100 });
        } catch (e) {
            console.warn("Video seek failed", e);
        }
      }

      // Always use new system - legacy removed
      console.log("PlayerBar: seek using new system");
      if (!newPlayer.isReady) {
        console.warn("PlayerBar: New player not ready for seek");
        return;
      }
      await newPlayer.setPosition(ms);
    } catch (e) {
      console.warn('seek failed', e);
    }
  };

  // cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      isSeekingRef.current = false;
    };
  }, []);

  return (
    <View 
      style={[
        styles.container, 
        { 
          bottom: modalVisible ? 0 : bottomOffset, 
          top: modalVisible ? 0 : undefined,
          zIndex: 9999 
        }
      ]} 
      pointerEvents="box-none"
    >
      {/* PlayerBar con márgenes laterales */}
      <View style={[styles.playerBarWrapper, { opacity: modalVisible ? 0 : 1 }]} pointerEvents={modalVisible ? 'none' : 'auto'}>
        <LinearGradient
          colors={['#451396ff', COLORS.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.playerBarContainer}
        >
          {/* Contenido principal */}
          <Pressable 
            onPress={() => {
              console.log('PlayerBar: content pressed (open modal)');
              openModal();
            }} 
            style={styles.content}
          >
            {isLoadingNewSong || isSkippingUnavailable || !songTitle || songTitle === 'Título' ? (
              <>
                {/* Skeleton para la portada */}
                <View style={styles.coverContainer}>
                  <Skeleton
                    colorMode="dark"
                    radius={6}
                    height={40}
                    width={40}
                    backgroundColor="rgba(255,255,255,0.15)"
                  />
                </View>
                {/* Skeleton para la metadata */}
                <View style={styles.meta}>
                  <View style={{ marginBottom: 6 }}>
                    <Skeleton
                      colorMode="dark"
                      width={120}
                      height={16}
                      radius={4}
                      backgroundColor="rgba(255,255,255,0.2)"
                    />
                  </View>
                  <View>
                    <Skeleton
                      colorMode="dark"
                      width={80}
                      height={12}
                      radius={4}
                      backgroundColor="rgba(255,255,255,0.1)"
                    />
                  </View>
                </View>
              </>
            ) : (
              <>
                {/* Cover / Video Container */}
                <View style={[
                  styles.coverContainer, 
                  // If video mode and we have a video, make it wider
                  (isVideoMode && videoUrl) && { width: 70, marginRight: 12 } 
                ]}>
                  <Image 
                    source={coverUrl ? { uri: coverUrl } : require("@/assets/images/melodia-logo-white.png")} 
                    style={[styles.cover, { opacity: (isVideoMode && videoUrl) ? 0 : 1 }]} 
                  />
                </View>

                <View style={styles.meta}>
                  <AppText weight="medium" numberOfLines={1} style={styles.title}>
                    {songTitle || 'Título'}
                  </AppText>
                  <AppText numberOfLines={1} style={styles.artist}>
                    {artistName}
                  </AppText>
                </View>
              </>
            )}
            {isLoadingNewSong || isSkippingUnavailable || !songTitle || songTitle === 'Título' ? (
              <View style={styles.playBtn}>
                <Skeleton
                  colorMode="dark"
                  radius={16}
                  height={32}
                  width={32}
                  backgroundColor="rgba(255,255,255,0.1)"
                />
              </View>
            ) : (
              <TouchableOpacity onPress={togglePlay} style={styles.playBtn}>
                <MaterialCommunityIcons name={isPlaying ? "pause" : "play"} size={32} color="#fff" />
              </TouchableOpacity>
            )}
          </Pressable>
          
          {/* Barra de progreso en la parte inferior */}
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <LinearGradient
                colors={["#d5adffff", COLORS.secondary, COLORS.tertiary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressBar, { width: `${Math.max(0, Math.min(100, progress * 100))}%` }]}
              />
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Video Component - Shared between Mini and Full modes */}
      {videoUrl && (
        <Video
            ref={videoRef}
            style={{
                position: 'absolute',
                // Mini Mode: Over the cover art area
                // Full Mode: Centered in the screen (approximate)
                top: modalVisible ? (insets.top + 140) : 8, // Increased top offset to center video
                left: modalVisible ? 0 : 16, // 8 (margin) + 8 (padding) = 16
                width: modalVisible ? '100%' : 70, // Wider in mini mode if video
                height: modalVisible ? 250 : 40,
                zIndex: modalVisible ? 1000 : 20, // Above playerBarWrapper (elevation 8)
                opacity: isVideoMode ? 1 : 0, // Only visible if in video mode
                borderRadius: 4,
                backgroundColor: 'black',
            }}
            source={{ uri: videoUrl }}
            useNativeControls={false}
            resizeMode={modalVisible ? ResizeMode.CONTAIN : ResizeMode.COVER}
            isLooping
            isMuted={true} // ALWAYS MUTE VIDEO to avoid double audio. We rely on main track.
            shouldPlay={isPlaying}
            onPlaybackStatusUpdate={status => setVideoStatus(() => status)}
            onLoad={() => {
                if (videoRef.current) {
                    videoRef.current.setPositionAsync(position);
                }
            }}
        />
      )}

      {/* Modal de pantalla completa */}
      <FullScreenPlayer
        visible={modalVisible}
        onClose={closeModal}
        songTitle={songTitle || 'Título'}
        artistName={artistName}
        coverUrl={coverUrl}
        isPlaying={isPlaying}
        position={position}
        duration={duration}
        barWidth={barWidth}
        onTogglePlay={togglePlay}
        onSeekStart={handleSeekStart}
        onSeekMove={handleSeekMove}
        onSeekEnd={handleSeekEnd}
        isSkippingUnavailable={isSkippingUnavailable}
        onBarLayout={(layout) => {
          if (typeof layout === 'number') {
            setBarWidth(layout);
            barLeftRef.current = 0;
          } else {
            const l: any = layout;
            setBarWidth(l.width ?? l);
            barLeftRef.current = l.pageX ?? 0;
          }
        }}
        onSkipBack={() => {}}
        onSkipForward={() => {}}
        formatTime={formatMs}
        setPlaylistsVisible={setPlaylistsVisible}
        playlistsVisible={playlistsVisible}
        source={newPlayer.getState()?.currentSource || null}
        // Video Props
        hasVideo={!!videoUrl}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    elevation: 20,
  },
  playerBarWrapper: {
  },
  playerBarContainer: {
    borderRadius: 8,
    marginHorizontal: 8,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 8,
    height: 56,
  },
  progressBarContainer: {
  },
  progressBarBackground: {
    height: 3,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 1.5,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 1.5,
  },
  cover: {
    width: 40,
    height: 40,
    borderRadius: 4,
    // marginRight: 16, // Moved to container
  },
  coverContainer: {
    marginRight: 16,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  meta: {
    flex: 1,
  },
  title: {
    color: "#fff",
    fontSize: 13,
    marginBottom: 2,
  },
  artist: {
    color: "#bdbdbd",
    fontSize: 12,
  },
  playBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  smallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 8,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 6,
  },
  thumb: {
    position: "absolute",
    top: -5,
    width: 14,
    height: 14,
    borderRadius: 10,
    backgroundColor: "#1DB954",
    transform: [{ translateX: -7 }],
  },
  thumbActive: {
    transform: [{ translateX: -7 }, { scale: 1.3 }],
  },
  barTouchArea: {
    paddingVertical: 6,
  },
  barContainerInner: {
    height: 6,
    backgroundColor: "#1a1a1a",
    width: "100%",
    borderRadius: 4,
    overflow: "hidden",
  },
  // slightly lower progress for compact feel
  progress: {
    height: 4,
    backgroundColor: "#1DB954",
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  timeText: {
    color: "#bdbdbd",
    fontSize: 11,
  },
  barContainerInnerCompact: {
    height: 4,
    backgroundColor: "#1a1a1a",
    width: "100%",
    borderRadius: 2,
    overflow: "hidden",
  },
  compactRow: {
    paddingHorizontal: 8,
    // make the compact bar slightly smaller vertically
    paddingTop: 6,
    paddingBottom: 4,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "#0B0B0B",
    alignItems: "center",
  },
  modalClose: {
    position: "absolute",
    top: 40,
    right: 20,
    padding: 8,
  },
  modalContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  modalCover: {
    width: 320,
    height: 320,
    borderRadius: 8,
  },
  controlBtn: {
    padding: 12,
  },
  playCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#1DB954",
    alignItems: "center",
    justifyContent: "center",
  },
});
