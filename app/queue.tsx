import React from 'react';
import { View, StyleSheet, SafeAreaView, TouchableOpacity, Alert, StatusBar } from 'react-native';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AppText from '@/components/AppText';
import { usePlayerManager } from '@/hooks/usePlayerManager';
import { useUser } from '@/context/user-context';
import { catalogService } from '@/services/catalogService';
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { COLORS } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import QueueItemRow from '@/components/player/ui/QueueItemRow';

interface QueueItem {
  id: string;
  key: string;
  songData: any;
  isCurrentSong: boolean;
  actualIndex: number;
}

export default function QueueScreen() {
  const router = useRouter();
  const { user } = useUser();
  const playerManager = usePlayerManager();
  
  // Queue state
  const [queueItems, setQueueItems] = React.useState<string[]>([]);
  const [songs, setSongs] = React.useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [currentSongId, setCurrentSongId] = React.useState<string | null>(null);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  const [isClearing, setIsClearing] = React.useState<boolean>(false);
  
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

  // Prepare data for draggable list - only show from current index forward
  const queueData = React.useMemo(() => {
    const visibleItems = queueItems.slice(currentIndex);
    return visibleItems.map((songId, index) => ({
      id: songId,
      key: `${songId}-${currentIndex + index}`,
      songData: songsById[String(songId)],
      isCurrentSong: index === 0, // First item is always current
      actualIndex: currentIndex + index,
    }));
  }, [queueItems, currentIndex, songsById]);

  // Handle song press - play from that position
  const handleSongPress = async (item: QueueItem) => {
    try {
      console.log('🎯 Queue song pressed:', item.id, 'at index:', item.actualIndex);
      await playerManager.setCurrent(item.actualIndex, 0);
      await playerManager.play();
    } catch (error) {
      console.warn('Failed to play song from queue:', error);
    }
  };

  // Handle item remove (swipe left)
  const handleRemoveItem = async (item: QueueItem) => {
    try {
      console.log('🗑️ Removing item:', item.id, 'at index:', item.actualIndex);
      await playerManager.removeFromQueue(item.actualIndex);
    } catch (error) {
      console.warn('Failed to remove item from queue:', error);
    }
  };

  // Handle reorder (drag & drop)
  const handleReorder = async (data: QueueItem[]) => {
    try {
      // Build new queue order including items before currentIndex
      const beforeCurrent = queueItems.slice(0, currentIndex);
      const reorderedFromCurrent = data.map(item => item.id);
      const newQueueItems = [...beforeCurrent, ...reorderedFromCurrent];
      
      console.log('🔄 Reordering queue:', { 
        beforeCurrent: beforeCurrent.length, 
        reordered: reorderedFromCurrent.length,
        total: newQueueItems.length 
      });
      
      // For now, load the new queue - this is a temporary solution
      // TODO: Implement proper reorderQueue method in PlayerManager
      await playerManager.loadQueue(newQueueItems, currentIndex);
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
                // Load a new queue with only the current song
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
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.container}
      >
        <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />
        
        {/* Header */}
        <SafeAreaView>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.headerButton}
            >
              <Feather name="chevron-left" size={24} color="#fff" />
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
        </SafeAreaView>

        {/* Queue info */}
        <View style={styles.queueInfo}>
          <AppText style={styles.queueInfoText}>
            {queueData.length} {queueData.length === 1 ? 'canción' : 'canciones'} en cola
          </AppText>
        </View>

        {/* Queue List */}
        <View style={styles.listContainer}>
          {queueData.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="queue-music" size={64} color="#666" />
              <AppText style={styles.emptyStateText}>
                No hay canciones en la cola
              </AppText>
            </View>
          ) : (
            <DraggableFlatList
              data={queueData}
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
                    isPlaying={isPlaying && item.isCurrentSong}
                  />
                </ScaleDecorator>
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </LinearGradient>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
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
    paddingBottom: 16,
  },
  queueInfoText: {
    fontSize: 14,
    color: '#aaa',
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 100, // Space for player bar
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
});