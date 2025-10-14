import React from 'react';
import { View, Image, StyleSheet, Pressable, ActivityIndicator, Animated, Easing } from 'react-native';
import { FlatList } from 'react-native';
import AppText from '@/components/AppText';
import playbackService from '@/services/playbackService';
import { useUser } from '@/context/user-context';
import fetchSongMetadata from '../utils/MetadataUtils';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { usePlayerManager } from '@/hooks/usePlayerManager';

type Props = {
  // full queue items array 
  queueItems: string[];
  songs: any[];
  // onReorder removed: reordering is no longer supported
  setIsPlaying: (v: boolean) => void;
  setCurrentSongId?: (id: string | null) => void;
  setPanEnabled?: (v: boolean) => void;
  isExpanded?: boolean;
  currentIndex: number; // now required - position in queueItems array
  onQueuePositionChanged?: () => void; // callback when queue position changes
};

export default function QueueDraggableList({ queueItems, songs, setIsPlaying, setCurrentSongId, setPanEnabled, isExpanded = false, currentIndex, onQueuePositionChanged }: Props) {
  const { user } = useUser();
  const newPlayer = usePlayerManager();
  React.useEffect(() => {
    // mount trace (kept minimal)
    console.log('QueueDraggableList mounted, queueItems:', queueItems?.length, 'currentIndex:', currentIndex, 'visibleItems:', queueItems?.slice(currentIndex)?.length);

    // subscribe to PlayerManager for playback status updates
    let mounted = true;
    
    if (!newPlayer.isReady) {
      console.log('QueueDraggableList: PlayerManager not ready yet');
      return;
    }

    // Initialize state from PlayerManager
    const initialState = newPlayer.getState();
    if (initialState && mounted) {
      setLocalIsPlaying(initialState.isPlaying || false);
    }

    // Subscribe to PlayerManager state changes
    const stateRemover = newPlayer.addStateChangeListener?.((state) => {
      if (!mounted) return;
      try {
        setLocalIsPlaying(state?.isPlaying || false);
      } catch (e) {
        setLocalIsPlaying(false);
      }
    });

    const metadataRemover = newPlayer.addMetadataChangeListener?.(() => {
      if (!mounted) return;
      setDummy((d) => d + 1);
    });

    return () => { 
      mounted = false; 
      try { stateRemover?.(); } catch (e) {} 
      try { metadataRemover?.(); } catch (e) {} 
    };
  }, [newPlayer.isReady]);

  const [localIsPlaying, setLocalIsPlaying] = React.useState<boolean>(false);
  const [dummy, setDummy] = React.useState<number>(0);
  const songsById = React.useMemo(() => {
    const m: Record<string, any> = {};
    for (const s of songs || []) if (s && s.id) m[String(s.id)] = s;
    return m;
  }, [songs]);
  // Track inner list scroll position so we only enable parent pan when
  // the inner list is at top (so upward drags scroll the list, downward
  // drags at top collapse the sheet).
  const [scrollOffset, setScrollOffset] = React.useState<number>(0);
  const [loadingIds, setLoadingIds] = React.useState<Record<string, boolean>>({});

  const setLoading = (id: string, v: boolean) => setLoadingIds((s) => ({ ...(s || {}), [id]: v }));

  // Small sound indicator similar to Spotify: three flat dots when paused,
  // animated vertical bars when playing. Size is aligned to the title fontSize (14).
  const SoundIndicator: React.FC<{ isPlaying: boolean }> = ({ isPlaying }) => {
    const HEIGHT = 14; // match songTitle fontSize
    const MIN_BAR = 2;
    const MAX_BAR = HEIGHT;
    const bar1 = React.useRef(new Animated.Value(isPlaying ? MAX_BAR : MIN_BAR)).current;
    const bar2 = React.useRef(new Animated.Value(isPlaying ? MAX_BAR * 0.6 : MIN_BAR)).current;
    const bar3 = React.useRef(new Animated.Value(isPlaying ? MAX_BAR * 0.85 : MIN_BAR)).current;

    React.useEffect(() => {
      let running = true;
      let loopAnim: Animated.CompositeAnimation | null = null;
      if (isPlaying) {
        // create three independent animated sequences with slight offsets
        const a1 = Animated.sequence([
          Animated.timing(bar1, { toValue: MAX_BAR * 0.4, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar1, { toValue: MAX_BAR, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar1, { toValue: MAX_BAR * 0.65, duration: 300, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        ]);
        const a2 = Animated.sequence([
          Animated.timing(bar2, { toValue: MAX_BAR * 0.8, duration: 250, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar2, { toValue: MAX_BAR * 0.3, duration: 250, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar2, { toValue: MAX_BAR * 0.6, duration: 250, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        ]);
        const a3 = Animated.sequence([
          Animated.timing(bar3, { toValue: MAX_BAR * 0.5, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar3, { toValue: MAX_BAR * 0.95, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.timing(bar3, { toValue: MAX_BAR * 0.45, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        ]);

        loopAnim = Animated.loop(Animated.parallel([a1, Animated.delay(80), a2, Animated.delay(60), a3]));
        try { loopAnim.start(); } catch (e) {}
      } else {
        // stop any running animations and set bars to flat small height
        try { bar1.stopAnimation(); bar2.stopAnimation(); bar3.stopAnimation(); } catch (e) {}
        Animated.timing(bar1, { toValue: MIN_BAR, duration: 120, useNativeDriver: false }).start();
        Animated.timing(bar2, { toValue: MIN_BAR, duration: 120, useNativeDriver: false }).start();
        Animated.timing(bar3, { toValue: MIN_BAR, duration: 120, useNativeDriver: false }).start();
      }
      return () => {
        running = false;
        try { loopAnim && loopAnim.stop(); } catch (e) {}
      };
    }, [isPlaying, bar1, bar2, bar3]);

    const barStyle = (animValue: Animated.Value) => ({
      width: 3,
      marginHorizontal: 2,
      backgroundColor: COLORS.secondary,
      borderRadius: 2,
      height: animValue,
      alignSelf: 'flex-end',
    } as any);

    // render paused (flat dots) vs playing (animated vertical bars)
    if (!isPlaying) {
      return (
        <View style={localStyles.soundContainer}>
          <View style={localStyles.soundDot} />
          <View style={localStyles.soundDot} />
          <View style={localStyles.soundDot} />
        </View>
      );
    }

    return (
      <View style={localStyles.soundContainer}>
        <Animated.View style={barStyle(bar1 as any)} />
        <Animated.View style={barStyle(bar2 as any)} />
        <Animated.View style={barStyle(bar3 as any)} />
      </View>
    );
  };




  // render item for the queue list (unified for all items)
  const renderQueueItem = ({ item, index }: any) => {
    // index is now the actual queue index (not relative to visible items)
    const s = songsById[item] ?? songs.find(song => String(song.id) === String(item)) ?? null;
    const sAny: any = s ?? {};
    const displayTitle: string = sAny?.title ?? sAny?.name ?? item;
    const artistsArr = sAny?.artists_names ?? sAny?.artists ?? [];
    const displayArtists: string = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || '');
    const coverUrl = sAny?.cover_url ?? sAny?.image_url ?? null;
    // determine if this is the currently playing item based on queue index
    const isCurrent = index === currentIndex;

    return (
      <Pressable onPress={() => handleQueueItemPress(item, index)}>
      <View style={[localStyles.queueItem, isCurrent ? localStyles.currentRow : null]}>
        <View style={[localStyles.row, isCurrent ? localStyles.currentRowInner : null]}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={localStyles.coverThumb} />
          ) : (
            <View style={[localStyles.coverThumb, { backgroundColor: 'rgba(255,255,255,0.02)' }]} />
          )}
          <View style={localStyles.meta}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {isCurrent ? <SoundIndicator isPlaying={localIsPlaying} /> : null}
              <AppText weight={'book'} style={[localStyles.songTitle, isCurrent ? localStyles.currentTitle : {}]} numberOfLines={1}>{displayTitle}</AppText>
            </View>
            <AppText style={localStyles.artistText} numberOfLines={1}>{displayArtists}</AppText>
          </View>

          <View style={localStyles.rightControl}>
            {isCurrent ? (
              <Pressable onPress={async (e:any) => {
                try { e?.stopPropagation?.(); } catch (er) {}
                try {
                  // Use PlayerManager for play/pause
                  const state = newPlayer.getState();
                  if (state?.isPlaying) {
                    await newPlayer.pause();
                    setIsPlaying(false);
                  } else {
                    await newPlayer.play();
                    setIsPlaying(true);
                  }
                } catch (e) { 
                  console.warn('queue play/pause failed', e); 
                }
              }} style={localStyles.playIconContainer}>
                {loadingIds[item] ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Feather name={localIsPlaying ? 'pause' : 'play'} size={18} color="#fff" />
                )}
              </Pressable>
            ) : (
              // No reorder handle anymore; keep a small placeholder so layout stays the same
              <View style={localStyles.reorderHandleTouchable} />
            )}
          </View>
        </View>
      </View>
      </Pressable>
    );
  };

  // extracted queue item press handler to keep JSX clean
  const handleQueueItemPress = async (item: string | null, queueIndex: number) => {
    if (!item) return;
    
    console.log('QueueDraggableList.handleQueueItemPress: clicked item', item, 'at queue index:', queueIndex);

    try {
      // Update queue position using PlayerManager
      await newPlayer.setCurrent(queueIndex, 0);
      
      // Force auto-play after setting current
      await newPlayer.play();
      
      // Haptic feedback
      try { Haptics.selectionAsync(); } catch (e) {}
      
      // Update parent state
      if (setCurrentSongId) setCurrentSongId(item);
      setIsPlaying(true);
      
      // Trigger parent re-sync
      if (onQueuePositionChanged) {
        onQueuePositionChanged();
      }
      
      console.log('QueueDraggableList.handleQueueItemPress: successfully loaded and started playing song at index', queueIndex);
    } catch (e) {
      console.warn('QueueDraggableList.handleQueueItemPress: failed to load song:', e);
    }
  };

  // Only show from current index forward (like the old head + tail system)
  const visibleItems = queueItems.slice(currentIndex);
  
  return (
    <FlatList
      data={visibleItems}
      scrollEnabled={!!isExpanded}
      nestedScrollEnabled={true}
      // ensure last items can scroll above any bottom overlays (player bar / safe area)
      contentContainerStyle={{ paddingBottom: 220 }}
      keyExtractor={(id: string, index: number) => {
        // Guard against undefined/null ids — fallback to index-based key
        try {
          if (id == null || id === '') return `idx_${currentIndex + index}`;
          // include actual queue index to allow duplicate ids to render as separate rows
          return `${String(id)}_${currentIndex + index}`;
        } catch (e) {
          return `idx_${currentIndex + index}`;
        }
      }}
      renderItem={({ item, index }) => {
        // Convert visible index back to actual queue index
        const actualQueueIndex = currentIndex + index;
        return renderQueueItem({ item, index: actualQueueIndex });
      }}
      // track scroll to coordinate gestures with parent sheet
      onScroll={(e: any) => {
        try {
          const y = e?.nativeEvent?.contentOffset?.y ?? 0;
          // dev log: confirm inner list scroll events
          // console.debug('QueueDraggableList onScroll', { y });
          setScrollOffset(y);
        } catch (e) {}
      }}
      onScrollBeginDrag={() => {
        // when the user starts scrolling, ensure parent pan is disabled so
        // the inner list receives the gesture
        try { setPanEnabled && setPanEnabled(false); } catch (e) {}
      }}
      onScrollEndDrag={() => {
        // when scroll ends and we're at top, re-enable parent pan so
        // downward drags can collapse the sheet
        try { if (scrollOffset <= 0) setPanEnabled && setPanEnabled(true); } catch (e) {}
      }}
    />
  );
}

const localStyles = StyleSheet.create({
  queueItem: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.03)' },
  row: { flexDirection: 'row', alignItems: 'center' },
  coverThumb: { width: 48, height: 48, borderRadius: 6, marginRight: 12, backgroundColor: 'rgba(255,255,255,0.02)' },
  meta: { flex: 1 },
  songTitle: { fontSize: 14, color: '#fff', fontWeight: '600' },
  currentTitle: { color: COLORS.secondary },
  artistText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  rightControl: { width: 48, alignItems: 'center', justifyContent: 'center' },
  reorderHandleTouchable: { padding: 8, alignItems: 'center', justifyContent: 'center' },
  reorderHandle: { padding: 6, alignItems: 'center', justifyContent: 'center' },
  reorderBar: { width: 18, height: 2, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 1 },
  playIconContainer: { padding: 6, alignItems: 'center', justifyContent: 'center' },
  currentRow: { backgroundColor: 'transparent' },
  currentRowInner: { alignItems: 'center' }
  ,
  soundContainer: { flexDirection: 'row', alignItems: 'flex-end', marginRight: 8 },
  soundDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.secondary, marginHorizontal: 2 }
});
