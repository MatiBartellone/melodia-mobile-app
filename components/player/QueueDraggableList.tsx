import React from 'react';
import { View, Image, StyleSheet, Pressable, ActivityIndicator, Animated, Easing } from 'react-native';
import { FlatList } from 'react-native';
import AppText from '@/components/AppText';
import playbackService from '@/services/playbackService';
import { useUser } from '@/context/user-context';
import fetchSongMetadata from './playerUtils';
import playerStore from './playerStore';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';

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
  React.useEffect(() => {
    // mount trace (kept minimal)
    console.log('QueueDraggableList mounted, queueItems:', queueItems?.length, 'currentIndex:', currentIndex, 'visibleItems:', queueItems?.slice(currentIndex)?.length);

    // subscribe to playback status & metadata so UI updates (play/pause icon)
    let mounted = true;
    const statusRem = playerStore.addStatusListener((status: any) => {
      if (!mounted) return;
      try {
        setLocalIsPlaying(!!(status?.isPlaying));
      } catch (e) {
        // fallback
        setLocalIsPlaying(false);
      }
    });
    const metaRem = playerStore.addMetadataListener(() => {
      if (!mounted) return;
      setDummy((d) => d + 1);
    });

    // initialize local play state from the actual player status so icons
    // reflect paused/playing immediately on mount
    (async () => {
      try {
        const s = await playerStore.getStatusAsync();
        if (!mounted) return;
        setLocalIsPlaying(!!(s as any)?.isPlaying);
      } catch (e) {}
    })();
    return () => { mounted = false; try { statusRem(); } catch (e) {} try { metaRem(); } catch (e) {} };
  }, []);

  const [localIsPlaying, setLocalIsPlaying] = React.useState<boolean>(playerStore.getLastIsPlaying());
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
              {isCurrent ? <SoundIndicator isPlaying={playerStore.getLastIsPlaying() || localIsPlaying} /> : null}
              <AppText weight={'book'} style={[localStyles.songTitle, isCurrent ? localStyles.currentTitle : {}]} numberOfLines={1}>{displayTitle}</AppText>
            </View>
            <AppText style={localStyles.artistText} numberOfLines={1}>{displayArtists}</AppText>
          </View>

          <View style={localStyles.rightControl}>
            {isCurrent ? (
              <Pressable onPress={async (e:any) => {
                try { e?.stopPropagation?.(); } catch (er) {}
                try {
                  if (playerStore.sound && playerStore.currentSongId === item) {
                    const status = await playerStore.getStatusAsync();
                    const playing = !!(status as any)?.isPlaying;
                    if (playing) { await playerStore.pause(); setIsPlaying(false); } else { await playerStore.play(); setIsPlaying(true); }
                    return;
                  }
                  let playbackUrl: string | null = null;
                  try { const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null; const found = window?.items?.find((it: any) => it.item_id === item); if (found) playbackUrl = found.playback ?? null; } catch (e) {}
                  if (!playbackUrl) { try { const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null; const found = window?.items?.find((it: any) => it.item_id === item); playbackUrl = found?.playback ?? null; } catch (e) {} }
                  if (!playbackUrl) return;
                  await playerStore.createOrLoad(item, playbackUrl, true, true);
                  if (setCurrentSongId) setCurrentSongId(item);
                  setIsPlaying(true);
                } catch (e) { console.warn('queue play/pause failed', e); }
              }} style={localStyles.playIconContainer}>
                {loadingIds[item] ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Feather name={(playerStore.currentSongId === item && (playerStore.getLastIsPlaying() || localIsPlaying)) ? 'pause' : 'play'} size={18} color="#fff" />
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
    
    // queueIndex is now the direct index in the queueItems array
    console.log('QueueDraggableList.handleQueueItemPress: clicked item', item, 'at queue index:', queueIndex);

    if (setCurrentSongId) setCurrentSongId(item);
    try { playerStore.setPlayingState(true); } catch (e) {}
    try { setIsPlaying(true); } catch (e) {}
    try { Haptics.selectionAsync(); } catch (e) {}
    try { setLoading(item, true); } catch (e) {}

    // Optimistic metadata update to trigger queue re-sync
    try {
      const s = songsById[item];
      if (s) {
        playerStore.setMetadata({ 
          title: s.title ?? s.name ?? null, 
          artist: Array.isArray(s.artists_names) ? s.artists_names.join(', ') : (s.artists && s.artists[0]) ?? null, 
          coverUrl: s.cover_url ?? s.image_url ?? null 
        });
      }
    } catch (e) {}

    // FIRST: Update queue position in backend before loading audio
    try {
      console.log('QueueDraggableList.handleQueueItemPress: calling setCurrent with index', queueIndex);
      if (user && user.id) await playbackService.setCurrent(user.id, { index: queueIndex, position_ms: 0 });
      console.log('QueueDraggableList.handleQueueItemPress: setCurrent completed successfully');
      
      // Trigger parent re-sync
      if (onQueuePositionChanged) {
        onQueuePositionChanged();
      }
    } catch (e) {
      console.warn('QueueDraggableList.handleQueueItemPress: setCurrent failed:', e);
    }

    try {
      // Fast path: try catalog presigned URL
      let playbackUrl: string | null = null;
      try {
        const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
        const found = window?.items?.find((it: any) => it.item_id === item);
        playbackUrl = found?.playback ?? null;
      } catch (e) {
        // ignore
      }

      if (playbackUrl) {
        try {
          try { await playerStore.unload(); } catch (e) {}
          await playerStore.createOrLoad(item, playbackUrl, true, true);
          try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
          setIsPlaying(true);
          try {
            const md = await fetchSongMetadata(item).catch(() => null);
            if (md) playerStore.setMetadata({ title: md?.title ?? null, artist: md?.artist ?? null, coverUrl: md?.coverUrl ?? null });
          } catch (e) {}
          if (setCurrentSongId) setCurrentSongId(item);
          return;
        } catch (e) {
          console.warn('queue: createOrLoad with catalog playback failed', e);
          playbackUrl = null;
        }
      }

      // fallback: try server for a playback URL

      try {
        const window = (user && user.id) ? await playbackService.current(user.id, 10, 10) : null;
        const found = window?.items?.find((it: any) => it.item_id === item);
        playbackUrl = found?.playback ?? null;
      } catch (e) {}

      if (playbackUrl) {
        try {
          try { await playerStore.unload(); } catch (e) {}
          await playerStore.createOrLoad(item!, playbackUrl, true, true);
          try { const s = await playerStore.getStatusAsync(); if (!(s as any)?.isPlaying) await playerStore.play(); } catch (ee) {}
          setIsPlaying(true);
          try {
            const md = await fetchSongMetadata(item).catch(() => null);
            if (md) playerStore.setMetadata({ title: md?.title ?? null, artist: md?.artist ?? null, coverUrl: md?.coverUrl ?? null });
          } catch (e) {}
          if (setCurrentSongId) setCurrentSongId(item);
          return;
        } catch (e) {
          console.warn('queue: createOrLoad with playbackService current failed', e);
        }
      }

      // last-resort fallback: load via playbackService through playerStore
      try {
        const ok = await playerStore.playSongById(item);
        if (ok) {
          if (setCurrentSongId) setCurrentSongId(item);
          setIsPlaying(true);
          return;
        }
      } catch (e) {
        console.warn('queue: playSongById fallback failed', e);
      }

    } catch (e) {
      console.warn('queue item press flow failed', e);
    } finally {
      try { setLoading(item, false); } catch (e) {}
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
