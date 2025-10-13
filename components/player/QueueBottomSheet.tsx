import React from 'react';
import { View, StyleSheet, Dimensions, Animated, PanResponder, Pressable, Image, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import QueueDraggableList from './QueueDraggableList';
import playerStore from './playerStore';
import AppText from '@/components/AppText';
import playbackService from '@/services/playbackService';
import { useUser } from '@/context/user-context';
import { AppState } from 'react-native';
import catalogService from '@/services/catalogService';
import { COLORS } from '@/constants/colors';
import { ActivityIndicator } from 'react-native';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function QueueBottomSheet({ visible, onClose }: Props) {
  const { user } = useUser();
  const [queue, setQueue] = React.useState<string[]>([]);
  const [songs, setSongs] = React.useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [currentSongId, setCurrentSongId] = React.useState<string | null>(null);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  // keep isPlaying in sync with playerStore status
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const status = await playerStore.getStatusAsync();
        if (!mounted) return;
        setIsPlaying(!!(status as any)?.isPlaying);
      } catch (e) {}
    })();
    const unsub = playerStore.addStatusListener((status: any) => {
      try { if (mounted) setIsPlaying(!!status?.isPlaying); } catch (e) {}
    });
    return () => { mounted = false; try { unsub(); } catch (e) {} };
  }, []);
  const [panEnabled, setPanEnabled] = React.useState<boolean>(true);
  const [isLoadingSongs, setIsLoadingSongs] = React.useState<boolean>(false);
  const [isExpanded, setIsExpanded] = React.useState<boolean>(false);
  const isExpandedRef = React.useRef(isExpanded);
  React.useEffect(() => { isExpandedRef.current = isExpanded; }, [isExpanded]);

  const top = React.useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const initialTop = React.useRef(SCREEN_HEIGHT * 0.4).current;
  React.useEffect(() => {
    if (!visible) return;
    (async () => {
      try {
        const userId = (user && user.id) ? user.id : null;
        if (!userId) {
          // no authenticated user: leave queue empty
          setQueue([]);
          return;
        }
        const q = await playbackService.getQueue(userId);
  // debug: raw getQueue response (removed console spam)
  // console.log('QueueBottomSheet: raw getQueue response', q);
        let idsRaw: any[] = [];
        if (Array.isArray(q)) idsRaw = q;
        else if (q?.items) idsRaw = q.items.map((i: any) => {
          if (typeof i === 'string') return i;
          return i?.item_id ?? i?.song_id ?? i?.id ?? null;
        });

        // Normalize: stringify ids, filter falsy, and deduplicate while preserving order
        const seen = new Set<string>();
        const ids: string[] = [];
        for (const raw of idsRaw) {
          const id = raw == null ? null : String(raw);
          if (!id) continue; // skip null/undefined/empty
          if (seen.has(id)) continue; // skip duplicates
          seen.add(id);
          ids.push(id);
        }

  setQueue(ids);
        // determine current song index from playerStore if available
        const curId = playerStore.currentSongId ?? null;
        let idx = -1;
        if (curId) idx = ids.findIndex((x) => x === curId);
        if (idx < 0) {
          // fallback: treat first item as current
          idx = 0;
        }
        setCurrentIndex(idx);
        setCurrentSongId(ids[idx] ?? null);
        if (ids.length > 0) {
          setIsLoadingSongs(true);
          try {
            const songsData = await catalogService.getSongsByIds(ids);
            setSongs(songsData || []);
          } finally {
            setIsLoadingSongs(false);
          }
        }
      } catch (e) {
        console.warn('QueueBottomSheet: failed to load queue', e);
      }
    })();

    // animate in
    Animated.timing(top, { toValue: initialTop, duration: 220, useNativeDriver: false }).start();
  }, [visible]);

  // NOTE: position syncing moved to playerStore.startPositionSync so it runs
  // globally and is not tied to the queue sheet visibility.

  // render-time trace removed to avoid log spam

  React.useEffect(() => {
    if (!visible) return;
    return () => {
      // animate out when unmounting
      Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start();
    };
  }, [visible]);

  // ref to store pan gesture start top value
  const startTopRef = React.useRef<number>(initialTop);
  // flag indicating we're animating the sheet to the top (expanded)
  const animToTopRef = React.useRef<boolean>(false);
  // screen Y coordinate where the inner list area starts
  const listAreaTopRef = React.useRef<number | null>(null);
  const setListAreaRef = React.useCallback((v: any) => {
    try {
      if (!v || !v.measureInWindow) { listAreaTopRef.current = null; return; }
      v.measureInWindow((x: number, y: number) => {
        listAreaTopRef.current = y;
      });
    } catch (e) { listAreaTopRef.current = null; }
  }, []);

  const pan = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (e) => {
        if (!panEnabled) return false;
        try {
          // If the sheet is collapsed and the user touched inside the
          // inner list area, do NOT start the parent pan - this prevents
          // list-area swipes from expanding the sheet. The inner list
          // will enable scrolling only once the sheet is expanded.
          const listAreaTop = listAreaTopRef.current;
          if (!isExpandedRef.current && listAreaTop != null) {
            const pageY = e?.nativeEvent?.pageY ?? null;
            if (pageY != null && pageY >= listAreaTop) return false;
          }
        } catch (err) {}
        return panEnabled;
      },
      onMoveShouldSetPanResponder: (e, g) => {
        if (!panEnabled) return false;
        try {
          const listAreaTop = listAreaTopRef.current;
          if (!isExpandedRef.current && listAreaTop != null) {
            const pageY = e?.nativeEvent?.pageY ?? null;
            if (pageY != null && pageY >= listAreaTop) return false;
          }
        } catch (err) {}
        if (!panEnabled) return false;
        const dy = g.dy;
        // when expanded, allow parent pan only for downward drags (to collapse)
        if (isExpandedRef.current) {
          return dy > 6 && Math.abs(dy) > Math.abs(g.dx);
        }
        return Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(g.dx);
      },
      onPanResponderGrant: () => {
        // capture the start top so we move relative to where the sheet currently is
        try {
          const v = (top as any)?._value ?? (top as any).__getValue?.() ?? initialTop;
          (startTopRef as any).current = v;
        } catch (e) {
          (startTopRef as any).current = initialTop;
        }
      },
      onPanResponderMove: (_e, g) => {
        // ignore moves while animating to top
        if (animToTopRef.current) return;
        const base = (startTopRef as any).current ?? initialTop;
        // if we started the gesture when the sheet was already at/near the
        // expanded top and the user is dragging up, ignore it so the sheet
        // stays fixed and the inner list can handle the gesture instead.
        const nearTop = (typeof base === 'number') && base <= 42;
        if (nearTop && g.dy < 0) return;
        const newTop = Math.max(0, base + g.dy);
        top.setValue(newTop);
      },
      onPanResponderRelease: (_e, g) => {
        const threshold = SCREEN_HEIGHT * 0.25;
        if (g.dy > threshold) {
          Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start(() => { setIsExpanded(false); onClose(); });
        } else if (g.dy < -threshold) {
          animToTopRef.current = true;
          Animated.timing(top, { toValue: 40, duration: 200, useNativeDriver: false }).start(() => {
            animToTopRef.current = false;
            setIsExpanded(true);
            // disable parent pan after expansion completes so the inner list
            // can enable scroll and receive gestures.
            try { setPanEnabled(false); } catch (e) {}
          });
        } else {
          Animated.timing(top, { toValue: initialTop, duration: 200, useNativeDriver: false }).start(() => setIsExpanded(false));
        }
      },
    })
  ).current;

  

  React.useEffect(() => {
    // When collapsed, ensure parent pan is enabled. When expanded, do not
    // forcibly disable the parent here — the inner list will disable/enable
    // the parent based on its scroll position so upward drags scroll the list.
    if (!isExpanded) setPanEnabled(true);
  }, [isExpanded]);

  // Keep currentIndex in sync when `currentSongId` changes (e.g. user
  // clicked an item in the list). This updates the visible head/tail so
  // the UI shows the queue from that item onward.
  React.useEffect(() => {
    if (!currentSongId) return;
    try {
      const idx = queue.findIndex((x) => x === currentSongId);
      if (idx >= 0) setCurrentIndex(idx);
    } catch (e) {}
  }, [currentSongId, queue]);

  const headHeight = 72;
  let canClear: boolean = false;
  try {
    if (Array.isArray(queue) && queue.length > 0) {
      const onlyCurrent = queue.length === 1 && queue[0] === (playerStore.currentSongId ?? null);
      canClear = !onlyCurrent;
    }
  } catch (e) { canClear = false; }

  if (!visible) return null;

  const headIndex = Math.max(0, currentIndex);
  const headId = queue[headIndex] ?? null;
  const tail = queue.slice(headIndex + 1);

  const renderHead = (headIdLocal: string | null) => {
    if (!headIdLocal) return null;
    const sAny: any = songs.find((s) => String(s.id) === String(headIdLocal)) || {};
    const displayTitle: string = sAny?.title ?? sAny?.name ?? headIdLocal;
    const artistsArr = sAny?.artists_names ?? sAny?.artists ?? [];
    const displayArtists: string = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || '');
    const coverUrl = sAny?.cover_url ?? sAny?.image_url ?? null;

    return (
      <View style={[styles.headContainer, { height: headHeight }]}> 
        <View style={styles.headInner}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.headCover} />
          ) : (
            <View style={[styles.headCover, { backgroundColor: 'rgba(255,255,255,0.02)' }]} />
          )}
          <View style={{ flex: 1, paddingLeft: 12 }}>
            <AppText weight={'book'} style={{ color: '#fff', fontSize: 16 }} numberOfLines={1}>{displayTitle}</AppText>
            <AppText style={{ color: COLORS.textSecondary, fontSize: 12 }} numberOfLines={1}>{displayArtists}</AppText>
          </View>
          <View style={{ width: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Pressable onPress={async () => {
              try {
                const pre = await playerStore.getStatusAsync();
                if (playerStore.sound && playerStore.currentSongId === headIdLocal) {
                  const playing = !!(pre as any)?.isPlaying;
                  if (playing) { await playerStore.pause(); setIsPlaying(false); } else { await playerStore.play(); setIsPlaying(true); }
                  return;
                }
                let playbackUrl: string | null = null;
                  // prefer server-side queue window for presigned playback URL
                  try { const uid = (user && user.id) ? user.id : null; if (uid) { const window = await playbackService.current(uid, 10, 10); const found = window?.items?.find((it: any) => it.item_id === headIdLocal); if (found) playbackUrl = found.playback ?? null; } } catch (e) {}
                if (!playbackUrl) return;
                await playerStore.createOrLoad(headIdLocal, playbackUrl, true);
                setIsPlaying(true);
                if (setCurrentSongId) setCurrentSongId(headIdLocal);
              } catch (e) { console.warn('head play failed', e); }
            }}>
              <Feather name={(playerStore.currentSongId === headIdLocal && (playerStore.getLastIsPlaying() || isPlaying)) ? 'pause' : 'play'} size={18} color="#fff" />
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.fullscreenContainer} pointerEvents="box-none">
      {/* debug UI removed */}
      <Pressable style={styles.backdrop} onPress={() => {
        Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start(() => onClose());
      }} />

      <Animated.View style={[styles.overlay, { top }]} {...(panEnabled ? pan.panHandlers : {})}> 
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>

        <View style={styles.content}>
          <View style={styles.headerRow}>
            <AppText style={styles.title}>Cola de reproducción</AppText>
            <View style={{ width: 56, alignItems: 'flex-end', paddingRight: 8 }}>
              <Pressable
                disabled={!canClear}
                style={!canClear ? { opacity: 0.4 } : undefined}
                onPress={async () => {
                  try {
                    const uid = (user && user.id) ? user.id : null;
                    if (!uid) {
                      console.warn('QueueBottomSheet.clearQueue: no authenticated user');
                      return;
                    }
                    const cur = playerStore.currentSongId ?? null;
                    if (cur) {
                      await playbackService.load(uid, { items: [cur], index: 0 });
                      setQueue([cur]);
                      try {
                        const songsData = await catalogService.getSongsByIds([cur]);
                        setSongs(songsData || []);
                      } catch (e) { setSongs([]); }
                      setCurrentIndex(0);
                      setCurrentSongId(cur);
                    } else {
                      try { await playbackService.load(uid, { items: [], index: 0 } as any); } catch (e) {}
                      setQueue([]); setSongs([]); setCurrentIndex(0); setCurrentSongId(null);
                    }
                  } catch (e) { console.warn('QueueBottomSheet.clearQueue failed', e); }
                }}
              >
                <Feather name="trash-2" size={18} color="#fff" />
              </Pressable>
            </View>
          </View>
          <View style={[styles.listContainer, { position: 'relative', flex: 1 }]}> 
            {queue.length === 0 ? (
              <AppText>La cola está vacía</AppText>
            ) : isLoadingSongs ? (
              <View style={{flex:1, alignItems:'center', justifyContent:'center'}}>
                <ActivityIndicator size="large" color="#fff" />
              </View>
            ) : (
              (
                <>
                  {/* sticky head overlay */}
                  <View ref={setListAreaRef} style={{ flex: 1}}>
                    <QueueDraggableList
                      headId={headId}
                      tail={tail}
                      songs={songs}
                      isExpanded={isExpanded}
                      setIsPlaying={setIsPlaying}
                      setCurrentSongId={setCurrentSongId}
                      setPanEnabled={setPanEnabled}
                    />
                  </View>
                </>
              )
            )}
          </View>
        </View>
      </Animated.View>
      {/* fixed bottom bar removed per request */}
    </View>
  );
}

const styles = StyleSheet.create({
  fullscreenContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)'
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    elevation: 12,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  handle: {
    width: 48,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)'
  },
  content: {
    flex: 1,
    padding: 0,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 24,
  }
  ,
  /* footer styles removed - header trash used instead */
  headContainer: {
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)'
  },
  headInner: { flexDirection: 'row', alignItems: 'center' },
  headCover: { width: 56, height: 56, borderRadius: 6 }
});
