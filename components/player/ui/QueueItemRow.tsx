import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Animated } from 'react-native';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import * as Haptics from 'expo-haptics';

// Reutilizando la animación exacta de CurrentSongItem
const SoundIndicator = ({ isPlaying }: { isPlaying: boolean }) => {
  const bar1 = React.useRef(new Animated.Value(0.3)).current;
  const bar2 = React.useRef(new Animated.Value(0.6)).current;
  const bar3 = React.useRef(new Animated.Value(0.4)).current;

  React.useEffect(() => {
    if (isPlaying) {
      const animateBar = (animValue: Animated.Value, minHeight: number, maxHeight: number) => {
        const createAnimation = () => {
          return Animated.sequence([
            Animated.timing(animValue, {
              toValue: maxHeight,
              duration: Math.random() * 200 + 300, // Random duration between 300-500ms
              useNativeDriver: false,
            }),
            Animated.timing(animValue, {
              toValue: minHeight,
              duration: Math.random() * 200 + 300, // Random duration between 300-500ms
              useNativeDriver: false,
            }),
          ]);
        };

        const loop = () => {
          createAnimation().start(() => {
            // Add random delay before next cycle for more organic feel
            setTimeout(loop, Math.random() * 100);
          });
        };

        // Start each bar with different initial delays
        setTimeout(loop, Math.random() * 400);
      };

      // Each bar has different height ranges for variety
      animateBar(bar1, 0.3, 0.9);
      animateBar(bar2, 0.2, 1.0);
      animateBar(bar3, 0.25, 0.8);
    } else {
      // When paused, show as flat dots at same height
      Animated.parallel([
        Animated.timing(bar1, { toValue: 0.2, duration: 200, useNativeDriver: false }),
        Animated.timing(bar2, { toValue: 0.2, duration: 200, useNativeDriver: false }),
        Animated.timing(bar3, { toValue: 0.2, duration: 200, useNativeDriver: false }),
      ]).start();
    }
  }, [isPlaying]);

  return (
    <View style={styles.soundIndicator}>
      <Animated.View style={[styles.soundBar, { 
        height: bar1.interpolate({
          inputRange: [0, 1],
          outputRange: [2, 10] // Dots más pequeños, barras más bajas
        }) 
      }]} />
      <Animated.View style={[styles.soundBar, { 
        height: bar2.interpolate({
          inputRange: [0, 1],
          outputRange: [2, 10]
        }) 
      }]} />
      <Animated.View style={[styles.soundBar, { 
        height: bar3.interpolate({
          inputRange: [0, 1],
          outputRange: [2, 10]
        }) 
      }]} />
    </View>
  );
};

interface QueueItem {
  id: string;
  key: string;
  songData: any;
  isCurrentSong: boolean;
  actualIndex: number;
}

interface Props {
  item: QueueItem;
  onPress: () => void;
  onRemove: () => void;
  onDrag: () => void;
  isActive: boolean;
  isPlaying: boolean;
  isCurrentSong?: boolean;
  onTogglePlay?: () => void;
}

export default function QueueItemRow({ 
  item, 
  onPress, 
  onRemove, 
  onDrag, 
  isActive, 
  isPlaying,
  isCurrentSong = false,
  onTogglePlay
}: Props) {
  const { songData } = item;
  const swipeableRef = React.useRef<Swipeable>(null);
  
  const displayTitle = songData?.title || songData?.name || 'Unknown';
  const artistsArr = songData?.artists_names || songData?.artists || [];
  const displayArtists = Array.isArray(artistsArr) 
    ? artistsArr.join(', ') 
    : (artistsArr || 'Unknown Artist');
  const coverUrl = songData?.cover_url || songData?.image_url || null;

  // Handle drag with haptics
  const handleDragStart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onDrag();
  };

  // Handle swipe open - auto-trigger removal after a shorter delay
  const handleSwipeOpen = () => {
    setTimeout(() => {
      onRemove();
    }, 800); // Reduced to 0.8 seconds for faster response
  };

  // Render right swipe action (delete)
  const renderRightAction = () => (
    <Animated.View style={styles.deleteAction}>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => {
          onRemove();
        }}
      >
        <MaterialIcons name="delete" size={24} color="#fff" />
        <AppText style={styles.deleteText}>Eliminar</AppText>
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={isCurrentSong ? undefined : renderRightAction}
      rightThreshold={isCurrentSong ? 0 : 60}
      onSwipeableWillOpen={isCurrentSong ? undefined : handleSwipeOpen}
      enabled={!isCurrentSong}
    >
      <Animated.View
        style={[
          styles.container,
          isActive && styles.activeContainer,
          isCurrentSong && styles.currentSongContainer,
        ]}
      >
        <TouchableOpacity
          style={styles.content}
          onPress={onPress}
          activeOpacity={0.7}
        >
          {/* Cover */}
          <View style={styles.coverContainer}>
            {coverUrl ? (
              <Image source={{ uri: coverUrl }} style={styles.cover} />
            ) : (
              <View style={[styles.cover, styles.placeholderCover]}>
                <MaterialIcons name="music-note" size={20} color="#666" />
              </View>
            )}
            

          </View>

          {/* Song info */}
          <View style={styles.songInfo}>
            {/* Text info */}
            <View style={styles.textInfo}>
              {/* Title row with sound indicator */}
              <View style={styles.titleRow}>
                {/* Sound indicator for current song - at title height */}
                {isCurrentSong && (
                  <SoundIndicator isPlaying={isPlaying} />
                )}
                <AppText 
                  style={[
                    styles.title,
                    isCurrentSong && styles.currentSongTitle,
                    isCurrentSong && styles.titleWithIndicator
                  ]} 
                  numberOfLines={1}
                >
                  {displayTitle}
                </AppText>
              </View>
              
              {/* Artist - same position as other songs */}
              <AppText 
                style={[
                  styles.artist,
                  isCurrentSong && styles.currentSongArtist
                ]} 
                numberOfLines={1}
              >
                {displayArtists}
              </AppText>
            </View>
          </View>

          {/* Drag handle or Play/Pause button */}
          {isCurrentSong ? (
            <TouchableOpacity
              style={styles.playButton}
              onPress={onTogglePlay}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MaterialIcons 
                name={isPlaying ? "pause" : "play-arrow"} 
                size={20} 
                color="#c9a9ff" 
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.dragHandle}
              onPressIn={handleDragStart}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MaterialIcons name="drag-indicator" size={24} color="#666" />
            </TouchableOpacity>
          )}
        </TouchableOpacity>
      </Animated.View>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1e1e2e',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  activeContainer: {
    backgroundColor: '#2a2a3e',
    transform: [{ scale: 1.02 }],
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  currentSongContainer: {
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  coverContainer: {
    position: 'relative',
  },
  cover: {
    width: 48,
    height: 48,
    borderRadius: 6,
  },
  placeholderCover: {
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  songInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  titleWithIndicator: {
    flex: 1,
  },
  soundIndicator: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    width: 14,
    height: 12,
    marginRight: 2,
  },
  soundBar: {
    width: 2,
    backgroundColor: '#c9a9ff',
    marginHorizontal: 0.5,
    borderRadius: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  currentSongTitle: {
    color: '#c9a9ff',
    fontWeight: '700',
  },
  artist: {
    fontSize: 14,
    color: '#aaa',
  },
  currentSongArtist: {
    color: '#fff',
    fontWeight: '400',
  },
  dragHandle: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(201, 169, 255, 0.15)',
    borderRadius: 16,
  },
  deleteAction: {
    backgroundColor: '#e74c3c',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    marginRight: 16,
    borderRadius: 8,
  },
  deleteButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    height: '100%',
  },
  deleteText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});