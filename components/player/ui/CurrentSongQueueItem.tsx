import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Animated } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';

interface QueueItem {
  id: string;
  key: string;
  songData: any;
  isCurrentSong: boolean;
  actualIndex: number;
}

interface Props {
  item: QueueItem;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export default function CurrentSongQueueItem({ item, isPlaying, onTogglePlay }: Props) {
  const { songData } = item;
  const animatedValue = React.useRef(new Animated.Value(0)).current;
  
  const displayTitle = songData?.title || songData?.name || 'Unknown';
  const artistsArr = songData?.artists_names || songData?.artists || [];
  const displayArtists = Array.isArray(artistsArr) 
    ? artistsArr.join(', ') 
    : (artistsArr || 'Unknown Artist');
  const coverUrl = songData?.cover_url || songData?.image_url || null;

  // Animate the listening indicator
  React.useEffect(() => {
    if (isPlaying) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(animatedValue, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(animatedValue, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      animation.start();
      return () => animation.stop();
    } else {
      animatedValue.setValue(0);
    }
  }, [isPlaying, animatedValue]);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.content}
        onPress={onTogglePlay}
        activeOpacity={0.7}
      >
        {/* Cover with play/pause overlay */}
        <View style={styles.coverContainer}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.cover} />
          ) : (
            <View style={[styles.cover, styles.placeholderCover]}>
              <MaterialIcons name="music-note" size={24} color="#666" />
            </View>
          )}
          
          {/* Play/Pause button overlay */}
          <View style={styles.playButtonOverlay}>
            <View style={styles.playButton}>
              <MaterialIcons 
                name={isPlaying ? "pause" : "play-arrow"} 
                size={20} 
                color="#fff" 
              />
            </View>
          </View>

          {/* Listening animation indicators */}
          {isPlaying && (
            <View style={styles.listeningIndicator}>
              <Animated.View 
                style={[
                  styles.listeningBar,
                  styles.bar1,
                  {
                    transform: [{
                      scaleY: animatedValue.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.3, 1],
                      })
                    }]
                  }
                ]} 
              />
              <Animated.View 
                style={[
                  styles.listeningBar,
                  styles.bar2,
                  {
                    transform: [{
                      scaleY: animatedValue.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.6, 0.3],
                      })
                    }]
                  }
                ]} 
              />
              <Animated.View 
                style={[
                  styles.listeningBar,
                  styles.bar3,
                  {
                    transform: [{
                      scaleY: animatedValue.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 0.6],
                      })
                    }]
                  }
                ]} 
              />
            </View>
          )}
        </View>

        {/* Song info */}
        <View style={styles.songInfo}>
          <AppText style={styles.title} numberOfLines={1}>
            {displayTitle}
          </AppText>
          <AppText style={styles.artist} numberOfLines={1}>
            {displayArtists}
          </AppText>
          <View style={styles.currentSongBadge}>
            <MaterialIcons name="volume-up" size={12} color={COLORS.primary} />
            <AppText style={styles.currentSongText}>Reproduciendo ahora</AppText>
          </View>
        </View>

        {/* Current song indicator (no drag handle) */}
        <View style={styles.currentIndicator}>
          <MaterialIcons name="graphic-eq" size={24} color={COLORS.primary} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#2a2a3e',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  coverContainer: {
    position: 'relative',
  },
  cover: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  placeholderCover: {
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 8,
  },
  playButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listeningIndicator: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 4,
    padding: 2,
  },
  listeningBar: {
    width: 2,
    backgroundColor: COLORS.primary,
    marginHorizontal: 0.5,
  },
  bar1: {
    height: 8,
  },
  bar2: {
    height: 10,
  },
  bar3: {
    height: 12,
  },
  songInfo: {
    flex: 1,
    marginLeft: 16,
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 2,
  },
  artist: {
    fontSize: 14,
    color: COLORS.accent,
    marginBottom: 4,
  },
  currentSongBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currentSongText: {
    fontSize: 12,
    color: COLORS.primary,
    marginLeft: 4,
    fontWeight: '500',
  },
  currentIndicator: {
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});