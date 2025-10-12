import React from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  Image,
  FlatList,
  Pressable,
} from 'react-native';
import AppText from '@/components/AppText';
import playbackService from '@/services/playbackService';
import catalogService from '@/services/catalogService';
import playerStore from './playerStore';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function QueueBottomSheet({ visible, onClose }: Props) {
  const initialTop = SCREEN_HEIGHT / 2; // half screen
  const top = React.useRef(new Animated.Value(initialTop)).current;

  const [queue, setQueue] = React.useState<string[]>([]);
  const [songs, setSongs] = React.useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);

  React.useEffect(() => {
    let mounted = true;
    if (visible) {
      Animated.timing(top, { toValue: initialTop, duration: 250, useNativeDriver: false }).start();
      // fetch queue when opening
      (async () => {
        try {
          const q = await playbackService.getQueue('u_guest');
          if (!mounted) return;
          const ids = q.items ?? [];
          setQueue(ids);
          setCurrentIndex(q.current_index ?? 0);
          if (ids.length > 0) {
            const songs = await catalogService.getSongsByIds(ids);
            if (!mounted) return;
            setSongs(songs);
          } else {
            setSongs([]);
          }
        } catch (e) {
          console.warn('failed to fetch queue', e);
        }
      })();
    } else {
      Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start();
    }
    return () => {
      mounted = false;
    };
  }, [visible]);

  const pan = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const newTop = Math.max(0, initialTop + gestureState.dy);
        top.setValue(newTop);
      },
      onPanResponderRelease: (_, gestureState) => {
        const threshold = SCREEN_HEIGHT * 0.25;
        if (gestureState.dy > threshold) {
          // user dragged down -> close
          Animated.timing(top, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: false }).start(() => onClose());
        } else if (gestureState.dy < -threshold) {
          // dragged up -> expand to full
          Animated.timing(top, { toValue: 40, duration: 200, useNativeDriver: false }).start();
        } else {
          // restore to half
          Animated.timing(top, { toValue: initialTop, duration: 200, useNativeDriver: false }).start();
        }
      },
    })
  ).current;

  const containerStyle = { top: top };

  if (!visible) return null;

  return (
    <View style={styles.fullscreenContainer} pointerEvents="box-none">
      {/* Backdrop: capture taps outside sheet to close and block underlying touches */}
      <Pressable style={styles.backdrop} onPress={onClose} />
      <Animated.View style={[styles.overlay, containerStyle]} {...pan.panHandlers}>
        <View style={styles.handleContainer}>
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
              <FlatList
                data={queue}
                keyExtractor={(id, idx) => `${id}-${idx}`}
                renderItem={({ item, index }) => {
                  const s = songs[index];
                  return (
                    <View style={styles.queueItem}>
                      <View style={styles.row}>
                        {s?.cover_url ? (
                          <Image source={{ uri: s.cover_url }} style={styles.coverThumb} />
                        ) : (
                          <View style={[styles.coverThumb, { backgroundColor: 'rgba(255,255,255,0.04)' }]} />
                        )}

                        <View style={styles.meta}>
                          <AppText style={[styles.songTitle, index === currentIndex ? styles.currentTitle : {}]} numberOfLines={1}>
                            {s?.title ?? item}
                          </AppText>
                          <AppText style={styles.artistText} numberOfLines={1}>
                            {Array.isArray(s?.artists_names) ? s.artists_names.join(', ') : (s?.artists_names ?? s?.artists ?? '')}
                          </AppText>
                        </View>

                        {/* Right-side control: play/pause for current, drag-handle otherwise */}
                        <View style={styles.rightControl}>
                          {index === currentIndex ? (
                            <Pressable
                              onPress={async () => {
                                const st = (await playerStore.getStatusAsync()) as any;
                                if (st?.isPlaying) {
                                  await playerStore.pause();
                                } else {
                                  await playerStore.play();
                                }
                              }}
                            >
                              <Feather name="play" size={20} color="#fff" />
                            </Pressable>
                          ) : (
                            <Pressable onLongPress={() => console.log('start reorder', item)}>
                              <View style={styles.reorderHandle}>
                                <View style={styles.reorderBar} />
                                <View style={[styles.reorderBar, { marginTop: 3 }]} />
                                <View style={[styles.reorderBar, { marginTop: 3 }]} />
                              </View>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                }}
              />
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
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
    backgroundColor: COLORS.background, // unify background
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
  },
  queueItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.03)'
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  coverThumb: {
    width: 48,
    height: 48,
    borderRadius: 6,
    marginRight: 12,
    backgroundColor: 'rgba(255,255,255,0.02)'
  },
  meta: {
    flex: 1,
  },
  songTitle: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600'
  },
  currentTitle: {
    color: COLORS.secondary
  },
  artistText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4
  },
  rightControl: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center'
  },
  reorderHandle: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  reorderBar: {
    width: 18,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 1
  }
});
