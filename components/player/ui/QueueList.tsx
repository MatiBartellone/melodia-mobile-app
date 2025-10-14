import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import CurrentSongItem from './CurrentSongItem';
import QueueItem from './QueueItem';
import { catalogService } from '@/services/catalogService';
import { usePlayerManager } from '@/hooks/usePlayerManager';

type Props = {
  onClose?: () => void;
};

export default function QueueList({ onClose }: Props) {
  // Get PlayerManager and its state
  const playerManager = usePlayerManager();
  
  // Local state for UI - EXACTLY like legacy QueueDraggableList
  const [songs, setSongs] = React.useState<any[]>([]);
  const [queueItems, setQueueItems] = React.useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);
  
  // Drag & drop state (simplified)
  const [draggedIndex, setDraggedIndex] = React.useState<number | null>(null);
  const [tempOrder, setTempOrder] = React.useState<string[]>([]);

  // Load songs data
  React.useEffect(() => {
    const loadSongs = async () => {
      try {
        // Load unique songs from queue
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

  // Subscribe to PlayerManager state - SIMPLE, like legacy
  React.useEffect(() => {
    if (!playerManager.isReady || !playerManager.playerManager) return;

    const manager = playerManager.playerManager;
    const initialState = manager.getState();
    if (initialState) {
      setQueueItems(initialState.queueItems || []);
      setCurrentIndex(initialState.currentIndex || 0);
      setIsPlaying(initialState.isPlaying || false);
    }

    const stateRemover = manager.addStateChangeListener?.((state) => {
      if (state) {
        setQueueItems(state.queueItems || []);
        setCurrentIndex(state.currentIndex || 0);
        setIsPlaying(state.isPlaying || false);
      }
    });

    return () => {
      try { stateRemover?.(); } catch (e) {}
    };
  }, [playerManager.isReady, playerManager.playerManager]);

  // Build songs lookup - EXACTLY like legacy
  const songsById = React.useMemo(() => {
    const byId: Record<string, any> = {};
    songs.forEach(song => {
      if (song?.id) byId[String(song.id)] = song;
    });
    return byId;
  }, [songs]);

  // Sync local temp order when not dragging - like legacy
  React.useEffect(() => {
    if (draggedIndex === null) {
      setTempOrder(queueItems);
    }
  }, [queueItems, draggedIndex]);

  // LEGACY APPROACH: Only show from current index forward
  const visibleItems = React.useMemo(() => {
    const items = draggedIndex !== null ? tempOrder : queueItems;
    return items.slice(currentIndex);
  }, [queueItems, currentIndex, draggedIndex, tempOrder]);

  // LEGACY APPROACH: Handle press with actual queue index
  const handleSongPress = async (item: string, actualIndex: number) => {
    try {
      console.log('🎯 Queue item pressed:', item, 'at index:', actualIndex);
      
      // Use setCurrent with the actual queue index (EXACTLY like legacy)
      await playerManager.setCurrent(actualIndex, 0);
      await playerManager.play();
      
    } catch (error) {
      console.warn('Failed to play song:', error);
    }
  };

  const handlePlayPause = async () => {
    try {
      if (isPlaying) {
        await playerManager.pause();
      } else {
        await playerManager.play();
      }
    } catch (error) {
      console.warn('Play/pause failed:', error);
    }
  };

  // Drag & drop handlers - simplified from legacy
  const reorderArray = (arr: string[], fromIndex: number, toIndex: number): string[] => {
    const newArr = [...arr];
    const [removed] = newArr.splice(fromIndex, 1);
    newArr.splice(toIndex, 0, removed);
    return newArr;
  };

  const handleDragStart = (index: number) => {
    console.log('🎯 Drag started at index:', index);
    setDraggedIndex(index);
  };

  const handleDragMove = (fromIndex: number, toIndex: number) => {
    if (draggedIndex === null) return;
    
    const clampedToIndex = Math.max(0, Math.min(toIndex, tempOrder.length - 1));
    if (clampedToIndex !== fromIndex) {
      console.log('🎯 Moving item from', fromIndex, 'to', clampedToIndex);
      const newOrder = reorderArray(tempOrder, fromIndex, clampedToIndex);
      setTempOrder(newOrder);
      setDraggedIndex(clampedToIndex);
    }
  };

  const handleDragEnd = async () => {
    console.log('🎯 Drag ended');
    if (draggedIndex === null) return;

    try {
      const originalIndex = queueItems.indexOf(tempOrder[draggedIndex]);
      const newIndex = draggedIndex;
      
      if (originalIndex !== newIndex && originalIndex >= 0) {
        console.log('🎯 Saving queue reorder...');
        
        // Calculate new current index - EXACTLY like legacy
        let newCurrentIndex = currentIndex;
        if (originalIndex === currentIndex) {
          newCurrentIndex = newIndex;
        } else if (originalIndex < currentIndex && newIndex >= currentIndex) {
          newCurrentIndex = currentIndex - 1;
        } else if (originalIndex > currentIndex && newIndex <= currentIndex) {
          newCurrentIndex = currentIndex + 1;
        }

        await playerManager.loadQueue(tempOrder, newCurrentIndex);
        console.log('🎯 Queue reorder saved');
      }
    } catch (error) {
      console.warn('🎯 Failed to save queue reorder:', error);
      setTempOrder(queueItems);
    } finally {
      setDraggedIndex(null);
    }
  };

  const handleRemoveFromQueue = async (listIndex: number) => {
    try {
      // Calculate actual queue index - like legacy
      const actualIndex = currentIndex + listIndex;
      if (actualIndex > currentIndex) { // Can't remove current song
        await playerManager.removeFromQueue(actualIndex);
      }
    } catch (error) {
      console.warn('Failed to remove from queue:', error);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {visibleItems.map((item, listIndex) => {
        const actualIndex = currentIndex + listIndex;
        const song = songsById[item] || songs.find(s => String(s.id) === String(item));
        const isCurrent = listIndex === 0; // First item is always current - LEGACY LOGIC
        const isDragging = draggedIndex === actualIndex;
        
        if (!song) return null;

        if (isCurrent) {
          return (
            <CurrentSongItem
              key={`current_${item}`}
              song={song}
              isPlaying={isPlaying}
              isLoading={false}
              onPlayPause={handlePlayPause}
            />
          );
        }

        return (
          <QueueItem
            key={`queue_${item}_${actualIndex}`}
            song={song}
            index={actualIndex}
            onPress={() => handleSongPress(item, actualIndex)}
            onRemove={() => handleRemoveFromQueue(listIndex)}
            onDragStart={handleDragStart}
            onDragMove={handleDragMove}
            onDragEnd={handleDragEnd}
            isDragging={isDragging}
            draggedIndex={draggedIndex}
          />
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: 20,
  },
});