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
  const [queueItems, setQueueItems] = React.useState<string[]>([]);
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

  // Re-sync queue state when song changes (for visual updates with duplicates)
  React.useEffect(() => {
    if (!visible) return;
    let mounted = true;
    
    // Function to sync with backend
    const syncQueueState = async () => {
      try {
        const userId = (user && user.id) ? user.id : null;
        if (!userId || !mounted) return;
        
        const q = await playbackService.getQueue(userId);
        console.log('QueueBottomSheet: re-syncing queue state', { backendIndex: q?.current_index, currentQueueItems: queueItems.length });
        
        // Update current index from backend
        if (typeof q?.current_index === 'number' && q.current_index >= 0 && queueItems.length > 0) {
          const newIndex = Math.min(q.current_index, queueItems.length - 1);
          setCurrentIndex(newIndex);
          setCurrentSongId(queueItems[newIndex] ?? null);
          console.log('QueueBottomSheet: synced to index', newIndex, 'song', queueItems[newIndex]?.substring(0, 6));
        }
      } catch (e) {
        console.warn('QueueBottomSheet: failed to re-sync queue state', e);
      }
    };

    // Listen to playerStore metadata changes as a proxy for song changes
    const metadataUnsub = playerStore.addMetadataListener(() => {
      if (!mounted) return;
      console.log('QueueBottomSheet: metadata changed, re-syncing queue state...');
      syncQueueState();
    });
    
    return () => { 
      mounted = false; 
      try { metadataUnsub(); } catch (e) {}
    };
  }, [visible, user, queueItems]);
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
          setQueueItems([]);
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

        // Normalize: stringify ids, filter falsy, preserve order and allow duplicates
        const ids: string[] = [];
        for (const raw of idsRaw) {
          const id = raw == null ? null : String(raw);
          if (!id) continue; // skip null/undefined/empty
          ids.push(id);
        }

        setQueueItems(ids);
        // get current index from backend response instead of searching by song_id
        let idx = 0;
        if (typeof q?.current_index === 'number' && q.current_index >= 0) {
          idx = Math.min(q.current_index, ids.length - 1);
        }
        setCurrentIndex(idx);
        setCurrentSongId(ids[idx] ?? null);
        console.log('QueueBottomSheet: synced with backend currentIndex:', idx, 'songId:', ids[idx]);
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

  // Remove this effect - currentIndex should only be managed by backend sync
  // to avoid conflicts with duplicate songs. The backend is the source of truth.

  let canClear: boolean = false;
  try {
    if (Array.isArray(queueItems) && queueItems.length > 0) {
      const onlyCurrent = queueItems.length === 1 && queueItems[0] === (playerStore.currentSongId ?? null);
      canClear = !onlyCurrent;
    }
  } catch (e) { canClear = false; }

  if (!visible) return null;

  // No more head/tail separation - use full queue with current index
  const validCurrentIndex = Math.max(0, Math.min(currentIndex, queueItems.length - 1));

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
                      setQueueItems([cur]);
                      try {
                        const songsData = await catalogService.getSongsByIds([cur]);
                        setSongs(songsData || []);
                      } catch (e) { setSongs([]); }
                      setCurrentIndex(0);
                      setCurrentSongId(cur);
                    } else {
                      try { await playbackService.load(uid, { items: [], index: 0 } as any); } catch (e) {}
                      setQueueItems([]); setSongs([]); setCurrentIndex(0); setCurrentSongId(null);
                    }
                  } catch (e) { console.warn('QueueBottomSheet.clearQueue failed', e); }
                }}
              >
                <Feather name="trash-2" size={18} color="#fff" />
              </Pressable>
            </View>
          </View>
          <View style={[styles.listContainer, { position: 'relative', flex: 1 }]}> 
            {queueItems.length === 0 ? (
              <AppText>La cola está vacía</AppText>
            ) : isLoadingSongs ? (
              <View style={{flex:1, alignItems:'center', justifyContent:'center'}}>
                <ActivityIndicator size="large" color="#fff" />
              </View>
            ) : (
              (
                <>
                  {/* full queue list with current index */}
                  <View ref={setListAreaRef} style={{ flex: 1}}>
                    <QueueDraggableList
                      queueItems={queueItems}
                      songs={songs}
                      isExpanded={isExpanded}
                      setIsPlaying={setIsPlaying}
                      setCurrentSongId={setCurrentSongId}
                      setPanEnabled={setPanEnabled}
                      currentIndex={validCurrentIndex}
                      onQueuePositionChanged={async () => {
                        // Re-sync with backend after queue position change
                        try {
                          const userId = (user && user.id) ? user.id : null;
                          if (!userId) return;
                          
                          await new Promise(resolve => setTimeout(resolve, 200)); // Small delay for backend consistency
                          const q = await playbackService.getQueue(userId);
                          console.log('QueueBottomSheet: manual re-sync after position change', { backendIndex: q?.current_index });
                          
                          if (typeof q?.current_index === 'number' && q.current_index >= 0 && queueItems.length > 0) {
                            const newIndex = Math.min(q.current_index, queueItems.length - 1);
                            setCurrentIndex(newIndex);
                            setCurrentSongId(queueItems[newIndex] ?? null);
                            console.log('QueueBottomSheet: manually synced to index', newIndex);
                          }
                        } catch (e) {
                          console.warn('QueueBottomSheet: manual re-sync failed', e);
                        }
                      }}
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
