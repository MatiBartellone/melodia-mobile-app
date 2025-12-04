import React, { useEffect, useState, useRef } from "react";
import { View, StyleSheet, Image, FlatList, ActivityIndicator, TouchableOpacity, Animated, Dimensions } from "react-native";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { useLocalSearchParams, useRouter } from "expo-router";
import catalogService from "@/services/catalogService";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import TrackItem from "@/components/collections/TrackItem";
import { Song } from "@/types/song";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { isSongBlocked } from "@/utils/songValidation";
import SimpleToast from "@/components/toasts/SimpleToast";

function formatDurationMs(ms: any) {
  if (ms == null) return "--:--";
  let n = Number(ms);
  if (isNaN(n)) return "--:--";
  n = Math.round(n / 1000);
  const m = Math.floor(n / 60);
  const s = n % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const { width } = Dimensions.get("window");
const HEADER_HEIGHT = 350;
const STICKY_HEADER_HEIGHT = 90;

export default function CollectionDetail() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const id = params.id as string;
  const [loading, setLoading] = useState(true);
  const [collection, setCollection] = useState<any | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const { user } = useUser();
  
  const scrollY = useRef(new Animated.Value(0)).current;
  const [stickyHeaderVisible, setStickyHeaderVisible] = useState(false);
  const player = usePlayerManager();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSource, setCurrentSource] = useState<string | null>(null);
  const [currentSongId, setCurrentSongId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (!showToast) return;
    const t = setTimeout(() => setShowToast(false), 1400);
    return () => clearTimeout(t);
  }, [showToast]);

  useEffect(() => {
    const updatePlayerState = () => {
      const state = player.getState?.();
      setIsPlaying(state?.isPlaying || false);
      setCurrentSource(state?.currentSource || null);
      setCurrentSongId(state?.currentSongId || null);
    };

    const removeListener = player.addStateChangeListener?.(updatePlayerState);
    updatePlayerState();
    return () => {
      removeListener?.();
    };
  }, [player]);

  const handleTrackPress = async (song: Song, index: number) => {
    if (!collection) return;
    const type = (collection.type || "coleccion").toString().toLowerCase();
    const source = `${type} ${collection.title || ""}`.trim();
    try {
      const state = player.getState?.();
      const currentSource = state?.currentSource || null;
      if (currentSource === source) {
        const queue = state?.queueItems || [];
        const idxInQueue = queue.indexOf(song.id);
        if (idxInQueue >= 0) {
          await player.setCurrent(idxInQueue, 0);
          await player.play();
          return;
        }
      }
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
      console.warn("CollectionDetail: Failed to handle track press", e);
      setToastMessage("No se pudo reproducir la canción");
      setShowToast(true);
    }
  };

  useEffect(() => {
    const listener = scrollY.addListener(({ value }) => {
      const shouldShow = value > 250;
      if (shouldShow !== stickyHeaderVisible) {
        setStickyHeaderVisible(shouldShow);
      }
    });
    return () => scrollY.removeListener(listener);
  }, [scrollY, stickyHeaderVisible]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!id) return;
      setLoading(true);
      try {
        if (user?.id) {
          const colsRes = await catalogService.listCollectionsByArtist(user.id);
          const items = colsRes && colsRes.items ? colsRes.items : Array.isArray(colsRes) ? colsRes : [];
          const found = items.find((c: any) => c.id === id);
          if (found) setCollection(found);
        }
      } catch (e) {
        // ignore
      }
      try {
        const songsRes = await catalogService.listCollectionSongs(id);
        let items: any[] = [];
        if (songsRes) {
          if (Array.isArray(songsRes.items)) items = songsRes.items;
          else if (Array.isArray(songsRes)) items = songsRes;
        }
        const norm = items.map((s: any, i: number) => ({
          id: s.id,
          title: s.title || s.name || "Untitled",
          duration_ms: s.duration_ms ?? s.duration ?? null,
          artists: s.artists_names || s.artists || [],
          track_number: typeof s.track_number === 'number' ? s.track_number : undefined,
          _orig_index: i,
          cover: s.cover || collection?.cover, // Fallback to collection cover
        }));
        
        norm.sort((a, b) => {
          if (a.track_number == null && b.track_number == null) return a._orig_index - b._orig_index;
          if (a.track_number == null) return 1;
          if (b.track_number == null) return -1;
          return a.track_number - b.track_number;
        });
        
        if (active) setSongs(norm.map(({ _orig_index, ...rest }) => rest) as unknown as Song[]);
      } catch (err) {
        console.error("Failed to load songs for detail", err);
        if (active) setSongs([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false };
  }, [id, user?.id]);

  const renderHeader = () => {
    if (!collection) return null;

    return (
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={['rgba(96, 36, 192, 0.3)', 'transparent']}
          style={StyleSheet.absoluteFill}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
        
        <View style={styles.coverContainer}>
          {collection.cover ? (
            <Image source={{ uri: collection.cover }} style={styles.coverImage} />
          ) : (
            <View style={[styles.coverImage, styles.coverPlaceholder]}>
              <Feather name="image" size={48} color="#666" />
            </View>
          )}
        </View>

        <View style={styles.infoContainer}>
          <AppText weight="bold" style={styles.title}>{collection.title}</AppText>
          <AppText style={styles.artist}>{(collection.artists_names || collection.artists || []).join(", ")}</AppText>
          
          <View style={styles.metaRow}>
            <View style={styles.pill}>
              <AppText style={styles.pillText}>{collection.type || 'Álbum'}</AppText>
            </View>
            <View style={[styles.pill, { backgroundColor: 'rgba(29,185,84,0.1)' }]}>
              <AppText style={[styles.pillText, { color: '#1DB954' }]}>{collection.state || 'Borrador'}</AppText>
            </View>
            {collection.scheduled_date && (
              <View style={styles.pill}>
                <Feather name="calendar" size={10} color="#aaa" style={{ marginRight: 4 }} />
                <AppText style={styles.pillText}>
                  {new Date(collection.scheduled_date).toLocaleDateString()}
                </AppText>
              </View>
            )}
          </View>

          <TouchableOpacity 
            style={styles.editBtn}
            onPress={() => router.push({ pathname: `/create/my-content/edit/${encodeURIComponent(collection.id)}` } as any)}
          >
            <Feather name="edit-2" size={16} color="#fff" style={{ marginRight: 8 }} />
            <AppText weight="bold" style={{ color: '#fff' }}>Editar Colección</AppText>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      {stickyHeaderVisible && (
        <Animated.View style={[styles.stickyHeader, { opacity: 1 }]}>
          <LinearGradient
            colors={[COLORS.background, 'rgba(18,18,18,0.95)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.stickyContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Feather name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <AppText weight="bold" style={styles.stickyTitle} numberOfLines={1}>
              {collection?.title}
            </AppText>
          </View>
        </Animated.View>
      )}

      {!stickyHeaderVisible && (
        <View style={styles.absoluteHeader}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      <Animated.FlatList
        data={songs}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={renderHeader}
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

          return (
            <TrackItem
              song={item}
              index={index}
              collectionState={(collection?.state ?? '').toLowerCase()}
              onPress={() => handleTrackPress(item, index)}
              isCurrentlyPlaying={isCurrentlyPlaying}
              isPlaying={isPlaying}
            />
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <AppText style={{ color: '#666' }}>No hay canciones en esta colección.</AppText>
          </View>
        }
      />
      <SimpleToast message={toastMessage} visible={showToast} bottom={100} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  absoluteHeader: {
    position: 'absolute',
    top: 50,
    left: 16,
    zIndex: 10,
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 90,
    zIndex: 20,
    paddingTop: 40,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  stickyContent: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  stickyTitle: {
    color: '#fff',
    fontSize: 18,
    flex: 1,
  },
  headerContainer: {
    paddingTop: 80,
    paddingBottom: 32,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  coverContainer: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 24,
  },
  coverImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  coverPlaceholder: {
    backgroundColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  infoContainer: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontSize: 24,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  artist: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  pillText: {
    color: '#ccc',
    fontSize: 12,
    fontWeight: '600',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 100,
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
});
