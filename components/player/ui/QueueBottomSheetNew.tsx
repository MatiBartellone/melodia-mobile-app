import React from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Dimensions, Modal, Animated, StatusBar } from 'react-native';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { usePlayerManager } from '@/hooks/usePlayerManager';
import { useUser } from '@/context/user-context';
import { catalogService } from '@/services/catalogService';
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from 'react-native-draggable-flatlist';
import { COLORS } from '@/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import QueueItemRow from '@/components/player/ui/QueueItemRow';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface QueueItem {
  id: string;
  key: string;
  songData: any;
  isCurrentSong: boolean;
  actualIndex: number;
  isDraggable: boolean;
}

interface Props {
  isVisible: boolean;
  onClose: () => void;
}

export default function QueueBottomSheet({ isVisible, onClose }: Props) {
  const { user } = useUser();
  const playerManager = usePlayerManager();
  const insets = useSafeAreaInsets();
  
  // Animation for slide up effect
  const slideAnimation = React.useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  
  // Queue state
  const [queueItems, setQueueItems] = React.useState<string[]>([]);
  const [songs, setSongs] = React.useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [currentSongId, setCurrentSongId] = React.useState<string | null>(null);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);

  // Handle modal visibility with animation
  React.useEffect(() => {
    if (isVisible) {
      // Animate in from bottom
      Animated.timing(slideAnimation, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      // Animate out to bottom
      Animated.timing(slideAnimation, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [isVisible, slideAnimation]);
  
  // Load songs data when queue changes
  React.useEffect(() => {
    const loadSongs = async () => {
      try {
        const uniqueIds = [...new Set(queueItems)];
        const songPromises = uniqueIds.map(id => catalogService.getSongById(id));
        const loadedSongs = await Promise.all(songPromises);
        setSongs(loadedSongs.filter(s => s !== null));
      } catch (error) {
        console.warn('Failed to load songs:', error);
      }
    };
    
    if (queueItems.length > 0) {
      loadSongs();
    }
  }, [queueItems]);

  // Subscribe to PlayerManager state
  React.useEffect(() => {
    if (!playerManager.isReady || !playerManager.playerManager) return;

    const manager = playerManager.playerManager;
    const initialState = manager.getState();
    if (initialState) {
      setQueueItems(initialState.queueItems || []);
      setCurrentIndex(initialState.currentIndex || 0);
      setCurrentSongId(initialState.currentSongId || null);
      setIsPlaying(initialState.isPlaying || false);
    }

    const stateRemover = manager.addStateChangeListener?.((state) => {
      if (state) {
        setQueueItems(state.queueItems || []);
        setCurrentIndex(state.currentIndex || 0);
        setCurrentSongId(state.currentSongId || null);
        setIsPlaying(state.isPlaying || false);
      }
    });

    return () => {
      try { stateRemover?.(); } catch (e) {}
    };
  }, [playerManager.isReady, playerManager.playerManager]);

  // Build songs lookup
  const songsById = React.useMemo(() => {
    const byId: Record<string, any> = {};
    songs.forEach(song => {
      if (song?.id) byId[String(song.id)] = song;
    });
    return byId;
  }, [songs]);

  // Prepare unified queue data - all songs in one list
  const allQueueItems = React.useMemo(() => {
    const allItems = queueItems.slice(currentIndex);
    
    return allItems.map((songId: string, index: number) => ({
      id: songId,
      key: `queue-${songId}-${index}`, // Unique key for each position
      songData: songsById[String(songId)],
      isCurrentSong: index === 0, // First item is current song
      actualIndex: currentIndex + index,
      isDraggable: index > 0, // Only next songs are draggable
    }));
  }, [queueItems, currentIndex, songsById]);

  // Separate for drag & drop (only draggable items)
  const draggableItems = React.useMemo(() => {
    return allQueueItems.filter((item: any) => item.isDraggable);
  }, [allQueueItems]);

  // Handle song press - play from that position (only for next songs)
  const handleSongPress = async (item: QueueItem) => {
    try {
      console.log('🎯 Queue song pressed:', item.id, 'at index:', item.actualIndex);
      await playerManager.setCurrent(item.actualIndex, 0);
      await playerManager.play();
    } catch (error) {
      console.warn('Failed to play song from queue:', error);
    }
  };

  // Handle current song play/pause
  const handleCurrentSongToggle = async () => {
    try {
      if (isPlaying) {
        await playerManager.pause();
      } else {
        await playerManager.play();
      }
    } catch (error) {
      console.warn('Failed to toggle current song:', error);
    }
  };

  // Handle item remove (swipe left) - only for next songs
  const handleRemoveItem = async (item: QueueItem) => {
    try {
      console.log('🗑️ Removing item:', item.id, 'at index:', item.actualIndex);
      await playerManager.removeFromQueue(item.actualIndex);
      console.log('🗑️ Item removed successfully');
    } catch (error) {
      console.warn('Failed to remove item from queue:', error);
    }
  };

  // Handle reorder (drag & drop) - only for next songs
  const handleReorder = async (data: QueueItem[]) => {
    try {
      // Extract only the song IDs from the reordered next songs
      const reorderedNext = data.map(item => item.id);
      
      console.log('🔄 Reordering queue from current position:', { 
        currentIndex,
        reorderedNext: reorderedNext.length,
        newOrder: reorderedNext
      });
      
      // Use the new non-disruptive reorder method
      await playerManager.reorderQueueFromCurrent(reorderedNext);
      
      console.log('🔄 Queue reordered successfully without interrupting playback');
      
    } catch (error) {
      console.warn('Failed to reorder queue:', error);
    }
  };

  // Clear queue (keep only current song)
  const clearQueue = async () => {
    if (queueItems.length <= 1) {
      console.log('Queue already has only current song or is empty');
      return;
    }

    Alert.alert(
      'Limpiar cola',
      '¿Estás seguro de que querés limpiar la cola? Solo se mantendrá la canción actual.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpiar',
          style: 'destructive',
          onPress: async () => {
            console.log('🧹 Clearing queue - keep ONLY current song');
            
            // IMMEDIATE UI update - show cleared queue instantly (ONLY current song)
            const currentSong = queueItems[currentIndex];
            const clearedQueue = currentSong ? [currentSong] : [];
            
            // Use React.startTransition to batch the updates and avoid flickering
            React.startTransition(() => {
              setQueueItems(clearedQueue);
              setCurrentIndex(0); // Reset index since current song is now at position 0
            });
            
            console.log('🧹 Queue cleared in UI immediately');
            
            // Backend call - fire and forget for maximum responsiveness
            playerManager.clearQueueFromCurrent().catch(error => {
              console.warn('Failed to clear queue in backend:', error);
              // Revert UI state on backend error
              const state = playerManager.getState();
              if (state) {
                setQueueItems(state.queueItems || []);
              }
            });
            
            console.log('🧹 Queue clear initiated in backend');
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={isVisible}
      transparent={true}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <Animated.View
          style={[
            styles.animatedContainer,
            {
              transform: [{ translateY: slideAnimation }],
            },
          ]}
        >
          <GestureHandlerRootView style={{ flex: 1 }}>
            <LinearGradient
              colors={['#1a1a2e', '#16213e', '#0f3460']}
              style={styles.container}
            >
              <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
              
              {/* Header */}
              <View style={[styles.header, { paddingTop: insets.top }]}>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.headerButton}
                >
                  <Feather name="chevron-down" size={24} color="#fff" />
                </TouchableOpacity>
                
                <AppText style={styles.headerTitle}>
                  Cola de reproducción
                </AppText>
                
                <TouchableOpacity
                  onPress={clearQueue}
                  style={styles.headerButton}
                  disabled={queueItems.length <= 1}
                >
                  <MaterialIcons 
                    name="delete-outline" 
                    size={24} 
                    color={queueItems.length <= 1 ? "#666" : "#fff"} 
                  />
                </TouchableOpacity>
              </View>

              {/* Queue info */}
              <View style={styles.queueInfo}>
                <AppText style={styles.queueInfoText}>
                  {queueItems.length} {queueItems.length === 1 ? 'canción' : 'canciones'} en cola
                </AppText>
              </View>

              {/* Unified Queue List */}
              {allQueueItems.length > 0 && (
                <DraggableFlatList
                  data={draggableItems}
                  onDragEnd={({ data }) => handleReorder(data)}
                  keyExtractor={(item) => item.key}
                  renderItem={({ item, drag, isActive }: RenderItemParams<QueueItem>) => (
                    <ScaleDecorator>
                      <QueueItemRow
                        item={item}
                        onPress={() => handleSongPress(item)}
                        onRemove={() => handleRemoveItem(item)}
                        onDrag={drag}
                        isActive={isActive}
                        isPlaying={false}
                      />
                    </ScaleDecorator>
                  )}
                  ListHeaderComponent={() => (
                    /* Current Song at the top - not draggable */
                    allQueueItems[0] ? (
                      <QueueItemRow
                        item={allQueueItems[0]}
                        onPress={() => {}} // No action on current song press
                        onRemove={() => {}} // Current song can't be removed
                        onDrag={() => {}} // Current song can't be dragged
                        isActive={false}
                        isPlaying={isPlaying}
                        isCurrentSong={true}
                        onTogglePlay={handleCurrentSongToggle}
                      />
                    ) : null
                  )}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                />
              )}

              {/* Empty state */}
              {allQueueItems.length === 0 && (
                <View style={styles.emptyNextSongs}>
                  <MaterialIcons name="queue-music" size={48} color="#666" />
                  <AppText style={styles.emptyStateText}>
                    No hay canciones en la cola
                  </AppText>
                </View>
              )}
            </LinearGradient>
          </GestureHandlerRootView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  animatedContainer: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  queueInfo: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  queueInfoText: {
    fontSize: 14,
    color: '#aaa',
  },
  listContent: {
    paddingBottom: 160,
  },
  emptyNextSongs: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    marginTop: 12,
  },
});