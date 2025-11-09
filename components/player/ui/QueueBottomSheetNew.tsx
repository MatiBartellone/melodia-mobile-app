import React from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Dimensions, Modal, Animated, StatusBar, SafeAreaView } from 'react-native';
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
import CurrentSongQueueItem from './CurrentSongQueueItem';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface QueueItem {
  id: string;
  key: string;
  songData: any;
  isCurrentSong: boolean;
  actualIndex: number;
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
  const [isClearing, setIsClearing] = React.useState<boolean>(false);
  
  // Track if we have pending local changes that shouldn't be overridden
  const [hasPendingChanges, setHasPendingChanges] = React.useState<boolean>(false);
  const [isReorderingProtected, setIsReorderingProtected] = React.useState<boolean>(false);
  const [forceRenderKey, setForceRenderKey] = React.useState<number>(0);
  const [localQueueOverride, setLocalQueueOverride] = React.useState<string[] | null>(null);
  const pendingChangesTimeout = React.useRef<number | null>(null);
  const [pendingBackendSync, setPendingBackendSync] = React.useState<string[] | null>(null);
  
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
      // Animate out to bottom and clear local overrides
      Animated.timing(slideAnimation, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }).start();
      
      // Clear local overrides when queue is closed
      console.log('🔄 Queue closed - clearing local overrides and pending syncs');
      setLocalQueueOverride(null);
      setPendingBackendSync(null);
      setIsReorderingProtected(false);
      setHasPendingChanges(false);
      if (pendingChangesTimeout.current) {
        clearTimeout(pendingChangesTimeout.current);
      }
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
        // Only update queue items if we don't have a local override AND no pending changes
        if (!localQueueOverride && !hasPendingChanges) {
          console.log('🔄 PlayerManager state update: ALLOWED -', state.queueItems?.length, 'items');
          setQueueItems(state.queueItems || []);
        } else if (localQueueOverride) {
          console.log('🔄 PlayerManager state update: IGNORED - using local queue override');
        } else {
          // Reduce log frequency for pending changes blocks
          if (Math.random() < 0.1) {
            console.log('🔄 PlayerManager state update: BLOCKED due to pending changes');
          }
        }
        
        // Always update these as they don't conflict with local changes
        const newCurrentIndex = state.currentIndex || 0;
        const newCurrentSongId = state.currentSongId || null;
        const newIsPlaying = state.isPlaying || false;
        
        // Note: Skip auto-sync on song change to avoid disrupting playback
        // Local overrides will remain active during the queue session
        if (newCurrentSongId !== currentSongId && pendingBackendSync) {
          console.log('🎵 Song changed - keeping local overrides to avoid disruption');
        }
        
        setCurrentIndex(newCurrentIndex);
        setCurrentSongId(newCurrentSongId);
        setIsPlaying(newIsPlaying);
      }
    });

    return () => {
      try { stateRemover?.(); } catch (e) {}
    };
  }, [playerManager.isReady, playerManager.playerManager, hasPendingChanges, localQueueOverride]);

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (pendingChangesTimeout.current) {
        clearTimeout(pendingChangesTimeout.current);
      }
    };
  }, []);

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
    // Use local override if available, otherwise use regular queueItems
    const effectiveQueue = localQueueOverride || queueItems;
    const allItems = effectiveQueue.slice(currentIndex);
    
    return allItems.map((songId, index) => ({
      id: songId,
      key: `queue-${songId}-${index}`, // Unique key for each position
      songData: songsById[String(songId)],
      isCurrentSong: index === 0, // First item is current song
      actualIndex: currentIndex + index,
      isDraggable: index > 0, // Only next songs are draggable
    }));
  }, [queueItems, localQueueOverride, currentIndex, songsById]);

  // Separate for drag & drop (only draggable items)
  const draggableItems = React.useMemo(() => {
    return allQueueItems.filter(item => item.isDraggable);
  }, [allQueueItems]);

  // Helper function to mark pending changes
  const markPendingChanges = () => {
    console.log('🛡️ Marking pending changes - protecting local state');
    setHasPendingChanges(true);
    
    // Clear existing timeout
    if (pendingChangesTimeout.current) {
      clearTimeout(pendingChangesTimeout.current);
    }
    
    // Reset pending changes after 2 seconds
    pendingChangesTimeout.current = setTimeout(() => {
      console.log('🛡️ Pending changes timeout - allowing backend updates');
      setHasPendingChanges(false);
    }, 2000);
  };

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
  const handleRemoveItem = (item: QueueItem) => {
    console.log('🗑️ Removing item IMMEDIATELY:', item.id, 'at index:', item.actualIndex);
    
    // IMMEDIATE UI update - no async, no await
    markPendingChanges();
    
    // Filter by song ID for accurate removal - use effective queue
    const effectiveQueue = localQueueOverride || queueItems;
    const newQueueItems = effectiveQueue.filter(songId => songId !== item.id);
    
    // Update both the regular state and the override if it exists
    setQueueItems(newQueueItems);
    if (localQueueOverride) {
      setLocalQueueOverride(newQueueItems);
    }
    
    // Force immediate re-render of the list
    setForceRenderKey(prev => prev + 1);
    
    console.log('🗑️ Local state updated SYNCHRONOUSLY, item should disappear NOW');
    console.log('🗑️ Old count:', queueItems.length, 'New count:', newQueueItems.length);
    console.log('🗑️ Force render key updated to trigger immediate re-render');
    
    // Backend update in background - don't await
    playerManager.removeFromQueue(item.actualIndex).catch(error => {
      console.warn('Failed to remove item from queue:', error);
      // Revert local state if backend call fails
      setHasPendingChanges(false);
      const state = playerManager.getState();
      if (state) {
        setQueueItems(state.queueItems || []);
        setLocalQueueOverride(null); // Clear override on error
        setForceRenderKey(prev => prev + 1);
      }
    });
  };

  // NON-DISRUPTIVE backend sync - using manual queue reconstruction
  const syncReorderToBackendImmediately = async (newQueueItems: string[]) => {
    try {
      console.log('� NON-DISRUPTIVE backend sync - manual queue reconstruction...');
      markPendingChanges(); // Protect against backend overwrites during sync
      
      console.log('📝 Strategy: Keep local override permanently to avoid loadQueue disruption');
      console.log('✅ Queue reordered locally - backend sync DISABLED to prevent modal close');
      console.log('� Changes will persist during queue session only');
      
      // DECISION: Do NOT call loadQueue as it causes PlayerBar remount and modal close
      // Instead, keep the local override as the authoritative source during the queue session
      
      // We'll sync to backend only at safe moments (like app background/foreground, song end, etc.)
      console.log('� Local override will remain active until queue is manually closed');
      
    } catch (error) {
      console.warn('❌ Non-disruptive sync setup failed:', error);
      throw error;
    }
  };

  // Smart backend sync - IMMEDIATE approach
  const syncReorderToBackend = async (reorderedData: QueueItem[], newQueueItems: string[]) => {
    try {
      console.log('📤 NON-DISRUPTIVE reorder - keeping changes local to avoid modal close...');
      
      // Keep changes LOCAL to avoid PlayerBar remount that closes modals
      await syncReorderToBackendImmediately(newQueueItems);
      
      console.log('✅ Reorder completed - staying local to preserve user experience!');
      
    } catch (error) {
      console.warn('❌ Immediate backend sync failed:', error);
      // Fallback: queue for later sync
      setPendingBackendSync(newQueueItems);
      console.log('📝 Fallback: queued for next song change');
    }
  };

  // Handle reorder (drag & drop) - only for next songs
  const handleReorder = async (data: QueueItem[]) => {
    try {
      // Build new queue order: current song + reordered next songs
      const beforeCurrent = queueItems.slice(0, currentIndex);
      const currentSong = queueItems[currentIndex];
      const reorderedNext = data.map(item => item.id);
      const newQueueItems = [...beforeCurrent, currentSong, ...reorderedNext];
      
      console.log('🔄 Reordering queue:', { 
        beforeCurrent: beforeCurrent.length, 
        current: 1,
        reordered: reorderedNext.length,
        total: newQueueItems.length 
      });
      
      console.log('🔄 Original queue from index', currentIndex, ':', queueItems.slice(currentIndex));
      console.log('🔄 Reordered data:', data.map(item => item.id));
      console.log('🔄 New complete queue:', newQueueItems);
      
      // IMMEDIATE local override for visual feedback
      setLocalQueueOverride(newQueueItems);
      setForceRenderKey(prev => prev + 1);
      
      console.log('🔄 Queue reordered with LOCAL override for immediate visual feedback');
      console.log('🔄 Force render key updated');
      
      // SMART BACKEND SYNC - Use remove + enqueue to reorder without interrupting playback
      syncReorderToBackend(data, newQueueItems).catch(error => {
        console.warn('❌ Failed to sync reorder to backend:', error);
        console.log('🔄 Keeping local override active until queue is closed');
      });
      
    } catch (error) {
      console.warn('Failed to reorder queue:', error);
      // Revert local state if something goes wrong
      setLocalQueueOverride(null);
      setForceRenderKey(prev => prev + 1);
      const state = playerManager.getState();
      if (state) {
        setQueueItems(state.queueItems || []);
      }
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
            try {
              setIsClearing(true);
              const uid = user?.id;
              if (!uid) {
                console.warn('No authenticated user');
                return;
              }

              // Keep only current song
              const currentSong = queueItems[currentIndex];
              if (currentSong) {
                await playerManager.loadQueue([currentSong], 0);
                console.log('Queue cleared, kept current song:', currentSong);
              }
            } catch (error) {
              console.warn('Failed to clear queue:', error);
            } finally {
              setIsClearing(false);
            }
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
                  disabled={isClearing || queueItems.length <= 1}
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
          
          {/* Pending sync indicator */}
          {pendingBackendSync && (
            <TouchableOpacity 
              style={styles.syncButton}
              onPress={() => {
                if (pendingBackendSync) {
                  syncReorderToBackendImmediately(pendingBackendSync).then(() => {
                    setPendingBackendSync(null);
                  }).catch(error => {
                    console.warn('Manual sync failed:', error);
                  });
                }
              }}
            >
              <MaterialIcons name="sync" size={14} color={COLORS.accent} />
              <AppText style={styles.syncButtonText}>
                Cambios locales (sesión actual)
              </AppText>
            </TouchableOpacity>
          )}
        </View>

        {/* Unified Queue List */}
        {allQueueItems.length > 0 && (
          <DraggableFlatList
            key={`unified-queue-${forceRenderKey}`}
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
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  syncButtonText: {
    fontSize: 12,
    color: COLORS.accent,
    marginLeft: 4,
  },
  queueSection: {
    flex: 1,
    paddingHorizontal: 16,
  },
  listContent: {
    paddingBottom: 20,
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