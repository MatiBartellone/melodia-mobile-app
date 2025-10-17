import React from 'react';
import { View, StyleSheet, Pressable, Image, ActivityIndicator, Animated } from 'react-native';
import { Feather } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';

interface Props {
  song: any;
  isPlaying: boolean;
  isLoading: boolean;
  onPlayPause: () => void;
}

// Simple sound indicator bars (like before)
const SoundIndicator = ({ isPlaying }: { isPlaying: boolean }) => {
  const bar1 = React.useRef(new Animated.Value(0.3)).current;
  const bar2 = React.useRef(new Animated.Value(0.6)).current;
  const bar3 = React.useRef(new Animated.Value(0.4)).current;

  React.useEffect(() => {
    if (isPlaying) {
      const animateBar = (animValue: Animated.Value, delay: number) => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(animValue, {
              toValue: 1,
              duration: 400 + delay,
              useNativeDriver: false,
            }),
            Animated.timing(animValue, {
              toValue: 0.2,
              duration: 400 + delay,
              useNativeDriver: false,
            }),
          ]),
          { iterations: -1 }
        ).start();
      };

      animateBar(bar1, 0);
      animateBar(bar2, 100);
      animateBar(bar3, 200);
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
          outputRange: ['5%', '80%'] // Same min height for all when paused
        }) 
      }]} />
      <Animated.View style={[styles.soundBar, { 
        height: bar2.interpolate({
          inputRange: [0, 1],
          outputRange: ['5%', '80%'] // Same min height for all when paused
        }) 
      }]} />
      <Animated.View style={[styles.soundBar, { 
        height: bar3.interpolate({
          inputRange: [0, 1],
          outputRange: ['5%', '80%'] // Same min height for all when paused
        }) 
      }]} />
    </View>
  );
};

export default function CurrentSongItem({ song, isPlaying, isLoading, onPlayPause }: Props) {
  const displayTitle = song?.title || song?.name || 'Unknown';
  const artistsArr = song?.artists_names || song?.artists || [];
  const displayArtists = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || 'Unknown Artist');
  const coverUrl = song?.cover_url || song?.image_url || null;

  return (
    <View style={styles.container}>
      {/* Cover */}
      {coverUrl ? (
        <Image source={{ uri: coverUrl }} style={styles.cover} />
      ) : (
        <View style={styles.coverPlaceholder} />
      )}
      
      {/* Song Info */}
      <View style={styles.info}>
        <View style={styles.titleRow}>
          {/* Sound Indicator - always show, changes based on playing state */}
          <SoundIndicator isPlaying={isPlaying} />
          
          <AppText 
            weight="book" 
            style={styles.title} 
            numberOfLines={1}
          >
            {displayTitle}
          </AppText>
        </View>
        <AppText style={styles.artist} numberOfLines={1}>
          {displayArtists}
        </AppText>
      </View>

      {/* Play/Pause Button - just icon, no circle */}
      <Pressable onPress={onPlayPause} style={styles.playButton}>
        {isLoading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Feather 
            name={isPlaying ? 'pause' : 'play'} 
            size={20} 
            color="#fff" 
          />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    minHeight: 80,
    backgroundColor: 'transparent',
    marginBottom: 2,
  },
  cover: {
    width: 48,
    height: 48,
    borderRadius: 6,
    marginRight: 12,
  },
  coverPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    color: COLORS.secondary, // Special color for current song
    fontWeight: '500',
    flex: 1,
  },
  artist: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  soundIndicator: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    width: 20,
    height: 16,
    marginRight: 8,
  },
  soundBar: {
    width: 3,
    backgroundColor: COLORS.secondary,
    marginHorizontal: 1,
    borderRadius: 1.5,
  },
  playButton: {
    padding: 2, // Keep original padding for touch area
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 0, // Push button right to align with drag handle (16px total from edge like dragHandle)
  },
});