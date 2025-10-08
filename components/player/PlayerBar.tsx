import React, { useEffect, useRef, useState, useCallback } from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity, ActivityIndicator, Linking, Pressable } from "react-native";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import catalogService from "@/services/catalogService";
import { useRouter } from 'expo-router';
import playerStore from './playerStore';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "@/constants/colors";
import FullScreenPlayer from "./FullScreenPlayer";

const HARD_CODED_SONG_ID = "68e168a2d0e30f33747725ec";
const HARD_CODED_COLLECTION_ID = "68e1689cd0e30f33747725eb";

export default function PlayerBar() {
  const insets = useSafeAreaInsets();
  const PLAYER_BAR_HEIGHT = 64;
  const TAB_BAR_HEIGHT = 60; // Altura aproximada de la TabBar
  // place player above the TabBar, not flush with bottom
  const bottomOffset = (insets.bottom || 0) + TAB_BAR_HEIGHT;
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
  const [songTitle, setSongTitle] = useState("Loading...");
  const [artistName, setArtistName] = useState("");
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const soundRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;
    console.log("PlayerBar: mounted");

    // If the playerStore already has the requested song loaded, reuse it and avoid network calls.
    // This prevents repeated calls to the playback endpoint when PlayerBar remounts.
    if (playerStore.currentSongId === HARD_CODED_SONG_ID && playerStore.sound) {
      console.log('PlayerBar: player already loaded for songId, reusing without network call');
      setLoading(false);
      setLoadError(false);
      setPlaybackUrl(playerStore.playbackUrl);
      setCoverUrl(playerStore.coverUrl ?? null);
      setSongTitle(playerStore.title ?? 'Título');
      setArtistName(playerStore.artist ?? '');
      // attach status callback so UI stays in sync
      playerStore.setStatusCallback((status: any) => {
        if (!status) return;
        // use ref to avoid closure staleness and to not override during active seeking
        if (!isSeekingRef.current) setPosition(status.positionMillis ?? 0);
        setDuration(status.durationMillis ?? 1);
        setIsPlaying((status as any).isPlaying ?? false);
      });
      return () => { mounted = false; };
    }

    const loadMetadataAndUrl = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        console.log("PlayerBar: fetching collection and playback");
  // Get collection metadata (to obtain cover)
  console.log("PlayerBar: calling getCollectionById", HARD_CODED_COLLECTION_ID);
  const coll = await catalogService.getCollectionById(HARD_CODED_COLLECTION_ID);
        console.log("PlayerBar: collection response", coll ? "ok" : "no-coll");
        // capture the cover value locally so we can use it later when setting metadata
        const collCover = coll ? (coll.cover_url ?? (coll.cover as any) ?? null) : null;
        if (mounted && coll) {
          setCoverUrl(collCover);
        }

  // Get playback url
  console.log("PlayerBar: calling getSongPlayback", HARD_CODED_SONG_ID);
  const resp = await catalogService.getSongPlayback(HARD_CODED_SONG_ID);
        if (mounted && resp && resp.playback) {
          setPlaybackUrl(resp.playback);

          // debug log the URL
          console.log("PlayerBar playback url:", resp.playback);

          // Diagnostic: try a HEAD request and a small ranged GET to help debug emulator networking
            try {
            try {
              const headRes = await fetch(resp.playback, { method: "HEAD" });
              console.log("PlayerBar HEAD status:", headRes.status, "ok?", headRes.ok);
            } catch (herr) {
              console.warn("PlayerBar HEAD failed:", herr);
            }
            try {
              const rangeRes = await fetch(resp.playback, { method: "GET", headers: { Range: "bytes=0-0" } });
              console.log("PlayerBar Range GET status:", rangeRes.status, "ok?", rangeRes.ok);
            } catch (rerr) {
              console.warn("PlayerBar Range GET failed:", rerr);
            }

            // Create or reuse shared player via playerStore (use songId to avoid reloads when signed URL rotates)
            await playerStore.createOrLoad(HARD_CODED_SONG_ID, resp.playback);
            soundRef.current = playerStore.sound;
            playerStore.setStatusCallback((status: any) => {
              if (!status) return;
              // while user is dragging, avoid clobbering the visual position
              if (!isSeekingRef.current) setPosition(status.positionMillis ?? 0);
              setDuration(status.durationMillis ?? 1);
              setIsPlaying((status as any).isPlaying ?? false);
            });
            // set metadata from server
            try {
              const songMeta = await catalogService.getSongById(HARD_CODED_SONG_ID);
              if (songMeta) {
                const t = songMeta.title || songMeta.name || "Unknown";
                const a = (songMeta.artists_names && songMeta.artists_names[0]) || (songMeta.artists && songMeta.artists[0]) || "";
                setSongTitle(t);
                setArtistName(a);
                // pass the captured cover (collCover) so we don't rely on React state being updated
                playerStore.setMetadata({ title: t, artist: a, coverUrl: collCover });
              }
            } catch (merr) {
              console.warn("PlayerBar metadata fetch failed:", merr);
            }
          } catch (audioErr) {
            console.warn("PlayerBar audio load failed:", audioErr);
            if (mounted) {
              setSongTitle("Error al reproducir");
              setArtistName("");
              setLoadError(true);
            }
          }
        }
      } catch (e) {
        console.warn("PlayerBar load error:", e);
        // show an error title so user knows something failed
        if (mounted) {
          setSongTitle("Error al cargar");
          setArtistName("");
          setLoadError(true);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadMetadataAndUrl();

    return () => {
      mounted = false;
      // Do not unload the shared sound here. playerStore manages the lifetime so navigation
      // to the full player screen doesn't stop playback.
      soundRef.current = null;
    };
  }, []);

  const togglePlay = async () => {
    const status = await playerStore.getStatusAsync();
    if (!status) return;
    const isPlaying = (status as any).isPlaying;
    if (isPlaying) await playerStore.pause(); else await playerStore.play();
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

  const openModal = () => setModalVisible(true);
  const closeModal = () => setModalVisible(false);

  const handleRetry = useCallback(() => {
    // reload
    setLoadError(false);
    setLoading(true);
    // call the loader again by invoking the effect via a small trick: recreate soundRef and call the load function
    // easiest path: reload the app-level loader by re-running the effect; here we simply call the same network logic
    (async () => {
      try {
        setLoading(true);
        const coll = await catalogService.getCollectionById(HARD_CODED_COLLECTION_ID);
        if (coll) setCoverUrl(coll.cover_url ?? (coll.cover as any) ?? null);
        const resp = await catalogService.getSongPlayback(HARD_CODED_SONG_ID);
        if (resp && resp.playback) {
          setPlaybackUrl(resp.playback);
          await playerStore.createOrLoad(HARD_CODED_SONG_ID, resp.playback);
          soundRef.current = playerStore.sound;
          playerStore.setStatusCallback((status: any) => {
            if (!status) return;
            if (!isSeekingRef.current) setPosition(status.positionMillis ?? 0);
            setDuration(status.durationMillis ?? 1);
            setIsPlaying((status as any).isPlaying ?? false);
          });
          try {
            const md = await catalogService.getSongById(HARD_CODED_SONG_ID);
            if (md) {
              const t = md.title || md.name || "Unknown";
              const a = (md.artists_names && md.artists_names[0]) || (md.artists && md.artists[0]) || "";
              setSongTitle(t);
              setArtistName(a);
              playerStore.setMetadata({ title: t, artist: a, coverUrl: coverUrl });
            }
          } catch (merr) {
            console.warn("Retry metadata fetch failed:", merr);
          }
          setLoadError(false);
        }
      } catch (err) {
        console.warn("Retry failed:", err);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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
      await playerStore.setPositionAsync(ms);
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
    <View style={[styles.container, { bottom: bottomOffset, zIndex: 50 }]} pointerEvents="box-none">
      {/* PlayerBar con márgenes laterales */}
      <View style={styles.playerBarWrapper}>
        <LinearGradient
          colors={["#0B0B0B", COLORS.primary, "#0B0B0B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.playerBarContainer}
        >
          {/* Contenido principal */}
          <Pressable 
            onPress={() => {
              console.log('PlayerBar: content pressed (open modal)');
              if (playbackUrl) {
                if (!playerStore.sound || playerStore.playbackUrl !== playbackUrl) {
                  playerStore.createOrLoad(HARD_CODED_SONG_ID, playbackUrl).catch(e => console.warn('playerStore createOrLoad failed', e));
                }
              }
              openModal();
            }} 
            style={styles.content}
          >
            <Image source={coverUrl ? { uri: coverUrl } : require("@/assets/images/melodia-logo-white.png")} style={styles.cover} />
            <View style={styles.meta}>
              <Text numberOfLines={1} style={styles.title}>{songTitle}</Text>
              <Text numberOfLines={1} style={styles.artist}>{artistName}</Text>
            </View>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : loadError ? (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <TouchableOpacity onPress={handleRetry} style={styles.smallBtn}>
                  <Text style={{ color: "#fff" }}>Reintentar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleOpen} style={styles.smallBtn}>
                  <Text style={{ color: "#fff" }}>Abrir</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity onPress={togglePlay} style={styles.playBtn}>
                <Feather name={isPlaying ? "pause" : "play"} size={20} color="#fff" />
              </TouchableOpacity>
            )}
          </Pressable>
          
          {/* Barra de progreso en la parte inferior */}
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <LinearGradient
                colors={["#0B0B0B", COLORS.secondary, COLORS.tertiary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressBar, { width: `${Math.max(0, Math.min(100, progress * 100))}%` }]}
              />
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Modal de pantalla completa */}
      <FullScreenPlayer
        visible={modalVisible}
        onClose={closeModal}
        songTitle={songTitle}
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
  onBarLayout={(layout) => {
          // support two shapes: a number (width) from the restored FullScreenPlayer
          // or an object { width, pageX } used by the previous gesture-based implementation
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
    paddingHorizontal: 16, // Márgenes laterales
  },
  playerBarContainer: {
    borderRadius: 12,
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
    paddingVertical: 12,
    paddingHorizontal: 16,
    height: 64,
  },
  progressBarContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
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
    marginRight: 8,
  },
  meta: {
    flex: 1,
  },
  title: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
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
