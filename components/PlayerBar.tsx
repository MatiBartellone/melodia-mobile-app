import React, { useEffect, useRef, useState, useCallback } from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity, ActivityIndicator, Linking, Pressable, Modal } from "react-native";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import catalogService from "@/services/catalogService";
import { useRouter } from 'expo-router';
import playerStore from './playerStore';
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HARD_CODED_SONG_ID = "68e168a2d0e30f33747725ec";
const HARD_CODED_COLLECTION_ID = "68e1689cd0e30f33747725eb";

export default function PlayerBar() {
  const insets = useSafeAreaInsets();
  const PLAYER_BAR_HEIGHT = 64;
  // place player flush with safe-area bottom; TabBar will add padding to push its icons above
  const bottomOffset = insets.bottom || 0;
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(1);
  const [barWidth, setBarWidth] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [thumbActive, setThumbActive] = useState(false);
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

            // Create or reuse shared player via playerStore
            await playerStore.createOrLoad(resp.playback);
            soundRef.current = playerStore.sound;
            playerStore.setStatusCallback((status: any) => {
              if (!status) return;
              // while user is dragging, avoid clobbering the visual position
              if (!isSeeking) setPosition(status.positionMillis ?? 0);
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
          await playerStore.createOrLoad(resp.playback);
          soundRef.current = playerStore.sound;
          playerStore.setStatusCallback((status: any) => {
            if (!status) return;
            setPosition(status.positionMillis ?? 0);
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

  return (
    <View style={[styles.container, { bottom: bottomOffset, zIndex: 50 }]} pointerEvents="box-none">
      {/* Compact bar: no seek interactions here. Tap to open full-screen player (separate screen). */}
      <Pressable
        onPress={() => {
          console.log('PlayerBar: bar pressed (open modal)');
          // open modal in-place; only create/load if the store is empty or URL differs
          if (playbackUrl) {
            if (!playerStore.sound || playerStore.playbackUrl !== playbackUrl) {
              playerStore.createOrLoad(playbackUrl).catch((e) => console.warn('playerStore createOrLoad failed', e));
            }
          }
          openModal();
        }}
        style={{ paddingVertical: 6 }}
      >
        <View style={styles.compactRow}>
          <View style={styles.barContainerInnerCompact}>
            <View style={[styles.progress, { width: `${Math.max(0, Math.min(100, progress * 100))}%` }]} />
          </View>
        </View>
      </Pressable>

      <View style={[styles.content, { height: PLAYER_BAR_HEIGHT }]} pointerEvents="auto"> 
  <Pressable onPress={() => { console.log('PlayerBar: content pressed (open modal)'); if (playbackUrl) { if (!playerStore.sound || playerStore.playbackUrl !== playbackUrl) playerStore.createOrLoad(playbackUrl).catch(e => console.warn('playerStore createOrLoad failed', e)); } openModal(); }} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Image source={coverUrl ? { uri: coverUrl } : require("@/assets/images/melodia-logo-white.png")} style={styles.cover} />
          <View style={styles.meta}>
            <Text numberOfLines={1} style={styles.title}>{songTitle}</Text>
            <Text numberOfLines={1} style={styles.artist}>{artistName}</Text>
          </View>
        </Pressable>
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
      </View>

      {/* Full-screen player is implemented in a separate screen: /app/player.tsx */}
      <Modal visible={modalVisible} animationType="slide" onRequestClose={closeModal}>
        <View style={styles.modalContainer}>
          <TouchableOpacity style={styles.modalClose} onPress={closeModal}>
            <Text style={{ color: '#fff' }}>Cerrar</Text>
          </TouchableOpacity>
          <View style={styles.modalContent}>
            <Image source={coverUrl ? { uri: coverUrl } : require("@/assets/images/melodia-logo-white.png")} style={styles.modalCover} />
            <Text style={[styles.title, { fontSize: 22, marginTop: 18 }]} numberOfLines={1}>{songTitle}</Text>
            <Text style={[styles.artist, { fontSize: 16 }]} numberOfLines={1}>{artistName}</Text>

            {/* Seek bar with times */}
            <View style={{ width: '95%', marginTop: 20 }}>
              <View
                style={{ height: 10, justifyContent: 'center' }}
                onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(evt) => {
                  // synchronous read of locationX
                  const x = evt.nativeEvent.locationX;
                  const w = barWidth || 1;
                  const ratio = Math.max(0, Math.min(1, x / w));
                  const ms = Math.floor(ratio * duration);
                  setIsSeeking(true);
                  setPosition(ms);
                }}
                onResponderMove={(evt) => {
                  const x = evt.nativeEvent.locationX;
                  const w = barWidth || 1;
                  const ratio = Math.max(0, Math.min(1, x / w));
                  const ms = Math.floor(ratio * duration);
                  setPosition(ms);
                }}
                onResponderRelease={async (evt) => {
                  const x = evt.nativeEvent.locationX;
                  const w = barWidth || 1;
                  const ratio = Math.max(0, Math.min(1, x / w));
                  const ms = Math.floor(ratio * duration);
                  setIsSeeking(false);
                  setPosition(ms);
                  try { await playerStore.setPositionAsync(ms); } catch (e) { console.warn('seek failed', e); }
                }}
              >
                <View style={styles.barContainerInner}>
                  <View style={[styles.progress, { width: `${Math.max(0, Math.min(100, (duration>0?position/duration:0) * 100))}%`, height: 6 }]} />
                </View>
              </View>
              <View style={styles.timeRow}>
                <Text style={styles.timeText}>{formatMs(position)}</Text>
                <Text style={styles.timeText}>{formatMs(duration)}</Text>
              </View>
            </View>

            {/* Controls row */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 28 }}>
              <TouchableOpacity onPress={async () => { try { await playerStore.setPositionAsync(0); } catch (e) { console.warn(e); } }} style={styles.controlBtn}>
                <Feather name="skip-back" size={28} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={togglePlay} style={[styles.playCircle, { marginHorizontal: 28 }]}>
                <Feather name={isPlaying ? 'pause' : 'play'} size={28} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => console.log('next pressed')} style={styles.controlBtn}>
                <Feather name="skip-forward" size={28} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#0B0B0B",
    minHeight: 56,
    zIndex: 9999,
    elevation: 20,
  },
  barContainer: {
    height: 3,
    backgroundColor: "#1a1a1a",
    width: "100%",
  },
  
  content: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 8,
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
