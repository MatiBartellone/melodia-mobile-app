import React from 'react';
import { View, StyleSheet, Pressable, Image, Animated, PanResponder } from 'react-native';
import { Feather } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import * as Haptics from 'expo-haptics';

interface Props {
  song: any;
  index: number;
  onPress: () => void;
  onRemove: () => void;
  onDragStart: (index: number) => void;
  onDragMove: (index: number, targetIndex: number) => void;
  onDragEnd: () => void;
  isDragging: boolean;
  draggedIndex: number | null;
  isDropTarget?: boolean;
}

export default function QueueItem({
  song,
  index,
  onPress,
  onRemove,
  onDragStart,
  onDragMove,
  onDragEnd,
  isDragging,
  draggedIndex,
  isDropTarget = false
}: Props) {
  const displayTitle = song?.title || song?.name || 'Unknown';
  const artistsArr = song?.artists_names || song?.artists || [];
  const displayArtists = Array.isArray(artistsArr) ? artistsArr.join(', ') : (artistsArr || 'Unknown Artist');
  const coverUrl = song?.cover_url || song?.image_url || null;

  // Simple animation values
  const translateX = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(1)).current;
  const opacity = React.useRef(new Animated.Value(1)).current;

  // Extremely simple pan responder
  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: () => {
          console.log('🎯 QueueItem: Pan responder grant for index', index);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        },

        onPanResponderMove: (_, gestureState) => {
          const { dy } = gestureState;

          // Only vertical drag from the handle
          if (!isDragging) {
            console.log('🎯 QueueItem: Starting drag for index', index);
            onDragStart(index);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            scale.setValue(1.05);
            opacity.setValue(0.9);
          }
          
          translateY.setValue(dy);
          
          // Simple target calculation
          const targetIndex = Math.round(dy / 80) + index;
          if (targetIndex !== index && targetIndex >= 0) {
            onDragMove(index, targetIndex);
          }
        },

        onPanResponderRelease: () => {
          console.log('🎯 QueueItem: Pan responder release for index', index);
          
          // Reset everything
          Animated.parallel([
            Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
            Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
            Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
            Animated.spring(opacity, { toValue: 1, useNativeDriver: true }),
          ]).start();

          // Always call onDragEnd
          console.log('🎯 QueueItem: Calling onDragEnd for index', index);
          onDragEnd();
        },
      }),
    [index, onDragStart, onDragMove, onDragEnd, onRemove, isDragging]
  );

  return (
    <Animated.View
      style={[
        styles.container,
        isDragging && styles.dragging,
        {
          transform: [
            { translateX },
            { translateY },
            { scale }
          ],
          opacity,
          zIndex: isDragging ? 1000 : 1,
        }
      ]}
    >
      {/* Main clickable content */}
      <Pressable onPress={onPress} style={styles.content}>
        {/* Cover */}
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={styles.cover} />
        ) : (
          <View style={styles.coverPlaceholder} />
        )}
        
        {/* Song Info */}
        <View style={styles.info}>
          <AppText 
            weight="book" 
            style={styles.title} 
            numberOfLines={1}
          >
            {displayTitle}
          </AppText>
          <AppText style={styles.artist} numberOfLines={1}>
            {displayArtists}
          </AppText>
        </View>
      </Pressable>

      {/* Drag Handle - positioned at the right */}
      <View 
        style={styles.dragHandle}
        {...panResponder.panHandlers}
      >
        <View style={styles.dragBar} />
        <View style={styles.dragBar} />
        <View style={styles.dragBar} />
      </View>

      {/* Delete indicator - removed since swipe to delete is no longer available */}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    marginBottom: 2,
  },
  dragging: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    minHeight: 80,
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
  title: {
    fontSize: 15,
    color: '#fff',
    fontWeight: '500',
    marginBottom: 4,
  },
  artist: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  dragHandle: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  dragBar: {
    width: 18,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.4)',
    borderRadius: 1,
    marginVertical: 1,
  },
  deleteIndicator: {
    position: 'absolute',
    right: 20,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,68,68,0.1)',
    paddingHorizontal: 16,
    borderRadius: 8,
  },
});