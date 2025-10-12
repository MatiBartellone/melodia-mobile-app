import React from 'react';
import { View, StyleSheet, Dimensions, Animated, PanResponder, Pressable } from 'react-native';
import QueueDraggableList from './QueueDraggableList';
import playerStore from './playerStore';
import AppText from '@/components/AppText';
import playbackService from '@/services/playbackService';
import catalogService from '@/services/catalogService';
import { COLORS } from '@/constants/colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function QueueBottomSheet({ visible, onClose }: Props) {
  const [queue, setQueue] = React.useState<string[]>([]);
  const [songs, setSongs] = React.useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [currentSongId, setCurrentSongId] = React.useState<string | null>(null);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [panEnabled, setPanEnabled] = React.useState<boolean>(true);

  const top = React.useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const initialTop = React.useRef(SCREEN_HEIGHT * 0.4).current;

  React.useEffect(() => {
    if (!visible) return;
    (async () => {
      try {
        const q = await playbackService.getQueue('u_guest');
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
          const songsData = await catalogService.getSongsByIds(ids);
          setSongs(songsData || []);
        }
      } catch (e) {
        console.warn('QueueBottomSheet: failed to load queue', e);
      }
    })();

    // animate in
    Animated.timing(top, { toValue: initialTop, duration: 220, useNativeDriver: false }).start();
  }, [visible]);

  // render-time trace removed to avoid log spam

  React.useEffect(() => {
    if (!visible) return;
    return () => {
      // animate out when unmounting
      Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start();
    };
  }, [visible]);

  const pan = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => panEnabled,
      onMoveShouldSetPanResponder: (_e, g) => panEnabled && Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => {
        const newTop = Math.max(0, initialTop + g.dy);
        top.setValue(newTop);
      },
      onPanResponderRelease: (_e, g) => {
        const threshold = SCREEN_HEIGHT * 0.25;
        if (g.dy > threshold) {
          Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start(() => onClose());
        } else if (g.dy < -threshold) {
          Animated.timing(top, { toValue: 40, duration: 200, useNativeDriver: false }).start();
        } else {
          Animated.timing(top, { toValue: initialTop, duration: 200, useNativeDriver: false }).start();
        }
      },
    })
  ).current;

  if (!visible) return null;

  return (
    <View style={styles.fullscreenContainer} pointerEvents="box-none">
      {/* debug UI removed */}
      <Pressable style={styles.backdrop} onPress={() => {
        Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start(() => onClose());
      }} />

      <Animated.View style={[styles.overlay, { top }]}> 
        <View style={styles.handleContainer} {...(panEnabled ? pan.panHandlers : {})}>
          <View style={styles.handle} />
        </View>

        <View style={styles.content}>
          <View style={styles.headerRow}>
            <AppText style={styles.title}>Cola de reproducción</AppText>
          </View>

          <View style={styles.listContainer}>
            {queue.length === 0 ? (
              <AppText>La cola está vacía</AppText>
            ) : (
              (() => {
                // show only current + following
                const headIndex = Math.max(0, currentIndex);
                const headId = queue[headIndex] ?? null;
                const tail = queue.slice(headIndex + 1);
                return (
                  <QueueDraggableList
                    headId={headId}
                    tail={tail}
                    songs={songs}
                    onReorder={async (newTail: string[]) => {
                      try {
                        // persist by merging with prefix (items before headIndex) and head
                        const prefix = queue.slice(0, headIndex + 1); // includes head
                        const newFull = [...prefix, ...newTail];
                        await playbackService.load('u_guest', { items: newFull, index: headIndex });
                        setQueue(newFull);
                        const songsData = await catalogService.getSongsByIds(newFull);
                        setSongs(songsData || []);
                        // currentIndex remains same (headIndex)
                        setCurrentIndex(headIndex);
                        setCurrentSongId(prefix[headIndex] ?? null);
                      } catch (e) {
                        console.warn('QueueBottomSheet: failed to persist reordered tail', e);
                      }
                    }}
                    setIsPlaying={setIsPlaying}
                    setCurrentSongId={setCurrentSongId}
                    setPanEnabled={setPanEnabled}
                  />
                );
              })()
            )}
          </View>
        </View>
      </Animated.View>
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
});
