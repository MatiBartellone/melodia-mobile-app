import React from 'react';
import { View, StyleSheet, Dimensions, Animated, PanResponder, Pressable, Image, Alert, Modal } from 'react-native';
import { Feather } from '@expo/vector-icons';
import QueueDraggableList from './QueueDraggableList';
import { usePlayerManager } from '@/hooks/usePlayerManager';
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
  const newPlayer = usePlayerManager();
  const [queueItems, setQueueItems] = React.useState<string[]>([]);
  const [songs, setSongs] = React.useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [currentSongId, setCurrentSongId] = React.useState<string | null>(null);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [usingNewSystem, setUsingNewSystem] = React.useState<boolean>(false);
  const [isClearing, setIsClearing] = React.useState<boolean>(false);
  const [showClearConfirmModal, setShowClearConfirmModal] = React.useState<boolean>(false);
  
  // keep isPlaying in sync with appropriate player system
  
  // Function to clear the queue (extracted for reuse)
  const clearQueue = async () => {
    try {
      const uid = (user && user.id) ? user.id : null;
      if (!uid) {
        console.warn('QueueBottomSheet.clearQueue: no authenticated user');
        return;
      }
      
      // Get current state from PlayerManager
      const state = newPlayer.getState();
      const currentIndex = state?.currentIndex ?? 0;
      const queueItems = state?.queueItems ?? [];
      const currentSong = state?.currentSongId;
      
      if (queueItems.length <= 1) {
        console.log('QueueBottomSheet: Queue already has only current song or is empty');
        return;
      }
      
      // Set clearing flag to prevent listener updates
      setIsClearing(true);
      
      // INSTANT visual feedback: clear everything first
      setQueueItems([]);
      setSongs([]);
      setCurrentIndex(0);
      setCurrentSongId(null);
      
      // Quick delay for visual effect, then show current song
      setTimeout(() => {
        if (currentSong) {
          setQueueItems([currentSong]);
          setCurrentIndex(0);
          setCurrentSongId(currentSong);
          const currentSongData = songs.find(s => String(s.id) === currentSong);
          setSongs(currentSongData ? [currentSongData] : []);
        }
      }, 50);
      
      // Remove all items except current in background
      // Do this sequentially but fast to avoid race conditions
      for (let i = queueItems.length - 1; i >= 0; i--) {
        if (i !== currentIndex) {
          try {
            await newPlayer.removeFromQueue(i);
          } catch (e) {
            console.warn(`Failed to remove item at index ${i}:`, e);
          }
        }
      }
      
      console.log('QueueBottomSheet: Queue cleared, kept current song:', currentSong);
    } catch (e) { 
      console.warn('QueueBottomSheet.clearQueue failed', e); 
    } finally {
      // Re-enable listeners
      setIsClearing(false);
    }
  };

  // Helper function to load song metadata
  const loadSongsForQueue = async (songIds: string[]) => {
    if (songIds.length > 0) {
      setIsLoadingSongs(true);
      try {
        const songsData = await catalogService.getSongsByIds(songIds);
        setSongs(songsData || []);
      } catch (e) {
        console.warn('Failed to load songs metadata:', e);
        setSongs([]);
      } finally {
        setIsLoadingSongs(false);
      }
    } else {
      setSongs([]);
    }
  };

  React.useEffect(() => {
    let mounted = true;
    const shouldUseNew = newPlayer.isReady && !!newPlayer.playerManager;
    setUsingNewSystem(shouldUseNew);
    
    let statusUnsub: (() => void) | undefined;
    let stateUnsub: (() => void) | undefined;
    
    if (shouldUseNew && newPlayer.addStateChangeListener) {
      // Use new system
      const state = newPlayer.getState();
      if (mounted && state) {
        setIsPlaying(state.isPlaying);
        // Update queue items from PlayerManager state
        if (state.queueItems) {
          setQueueItems(state.queueItems);
          const currentIdx = state.currentIndex ?? 0;
          setCurrentIndex(currentIdx);
          setCurrentSongId(state.currentSongId);
          // Load metadata for new queue
          loadSongsForQueue(state.queueItems);
        }
      }
      
      stateUnsub = newPlayer.addStateChangeListener((state) => {
        if (mounted && !isClearing) {
          setIsPlaying(state.isPlaying);
          // Update queue items when state changes (but not during clear operation)
          if (state.queueItems) {
            setQueueItems(state.queueItems);
            const currentIdx = state.currentIndex ?? 0;
            setCurrentIndex(currentIdx);
            setCurrentSongId(state.currentSongId);
            // Load metadata for new queue
            loadSongsForQueue(state.queueItems);
          }
        }
      });
    }

    return () => { 
      mounted = false; 
      try { statusUnsub && statusUnsub(); } catch (e) {} 
      try { stateUnsub && stateUnsub(); } catch (e) {}
    };
  }, [newPlayer.isReady, isClearing]);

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

    // No need for additional listeners - PlayerManager state changes handle everything
    
    return () => { 
      mounted = false; 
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
        
        // Load song metadata
        await loadSongsForQueue(ids);
      } catch (e) {
        console.warn('QueueBottomSheet: failed to load queue', e);
      }
    })();

    // animate in
    Animated.timing(top, { toValue: initialTop, duration: 220, useNativeDriver: false }).start();
  }, [visible]);

  // NOTE: position syncing is handled by PlayerManager.startPositionSync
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
      const state = newPlayer.getState();
      const currentSong = state?.currentSongId ?? null;
      const onlyCurrent = queueItems.length === 1 && queueItems[0] === currentSong;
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
                onPress={() => {
                  setShowClearConfirmModal(true);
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
      
      {/* Clear Queue Confirmation Modal */}
      <Modal
        visible={showClearConfirmModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowClearConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Feather name="trash-2" size={24} color="#FF6B6B" />
              <AppText style={styles.modalTitle}>Limpiar cola</AppText>
            </View>
            
            <AppText style={styles.modalMessage}>
              ¿Estás seguro de que quieres limpiar toda la cola de reproducción? Se mantendrá únicamente la canción actual.
            </AppText>
            
            <View style={styles.modalButtons}>
              <Pressable 
                style={styles.modalButtonCancel}
                onPress={() => setShowClearConfirmModal(false)}
              >
                <AppText style={styles.modalButtonCancelText}>Cancelar</AppText>
              </Pressable>
              
              <Pressable 
                style={styles.modalButtonConfirm}
                onPress={async () => {
                  setShowClearConfirmModal(false);
                  await clearQueue();
                }}
              >
                <AppText style={styles.modalButtonConfirmText}>Limpiar</AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  headCover: { width: 56, height: 56, borderRadius: 6 },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF6B6B',
  },
  modalMessage: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButtonCancel: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
  },
  modalButtonCancelText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  modalButtonConfirm: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
  },
  modalButtonConfirmText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
