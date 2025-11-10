import React from 'react';
import { View, StyleSheet, Pressable, Image, Animated, PanResponder, I18nManager } from 'react-native';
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

  // Animation values
  const translateX = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(1)).current;
  const opacity = React.useRef(new Animated.Value(1)).current;

  // local state refs
  const isSwipingRef = React.useRef(false);
  const isVerticalDraggingRef = React.useRef(false);
  const startXRef = React.useRef(0);
  const startYRef = React.useRef(0);

  // Drag handle pan responder (vertical reorder)
  const dragPanResponder = React.useMemo(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),

      onPanResponderGrant: () => {
        // start vertical drag
        isVerticalDraggingRef.current = true;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onDragStart(index);
        scale.setValue(1.05);
        opacity.setValue(0.9);
      },

      onPanResponderMove: (_e, gestureState) => {
        const { dy } = gestureState;
        translateY.setValue(dy);
        // estimate target
        const targetIndex = Math.round(dy / 80) + index;
        if (targetIndex !== index && targetIndex >= 0) onDragMove(index, targetIndex);
      },

      onPanResponderRelease: () => {
        isVerticalDraggingRef.current = false;
        Animated.parallel([
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
          Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
          Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
          Animated.spring(opacity, { toValue: 1, useNativeDriver: true }),
        ]).start();
        onDragEnd();
      },
    }),
  [index, onDragStart, onDragMove, onDragEnd]);

  // Swipe pan responder (horizontal swipe to delete) - attached to the whole item
  const swipePanResponder = React.useMemo(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, g) => {
        // only start responder for mostly-horizontal moves
        return Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy);
      },

      onPanResponderGrant: (e, g) => {
        isSwipingRef.current = false;
        startXRef.current = g.x0 ?? 0;
        startYRef.current = g.y0 ?? 0;
      },

      onPanResponderMove: (_e, gestureState) => {
        const { dx, dy } = gestureState;
        // if user starts moving horizontally, treat as swipe
        if (Math.abs(dx) > Math.abs(dy)) {
          isSwipingRef.current = true;
          // only allow left swipe (delete). If RTL layout, invert sign
          const sign = I18nManager.isRTL ? 1 : -1;
          const clamped = Math.max(-220, Math.min(20, sign * dx)); // clamp to left only
          // set negative translateX for left swipe visually
          translateX.setValue(clamped);
        }
      },

      onPanResponderRelease: (_e, gestureState) => {
        const { dx } = gestureState;
        const sign = I18nManager.isRTL ? 1 : -1;
        const moved = sign * dx; // positive when swiped left in LTR
        const threshold = 100;

        if (moved > threshold) {
          // commit delete: animate off screen and call onRemove
          Animated.timing(translateX, { toValue: -300, duration: 180, useNativeDriver: true }).start(() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            // small delay for animation to finish
            try { onRemove(); } catch (e) { console.warn('onRemove failed', e); }
            // reset value in case component remains mounted for a moment
            translateX.setValue(0);
          });
        } else {
          // spring back
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
        }
        isSwipingRef.current = false;
      },

      onPanResponderTerminate: () => {
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
        isSwipingRef.current = false;
      }
    }),
  [onRemove]);

  // delete icon opacity/scale based on translateX
  const deleteOpacity = translateX.interpolate({
    inputRange: [-180, -60, 0],
    outputRange: [1, 0.6, 0],
    extrapolate: 'clamp',
  });
  const deleteTranslate = translateX.interpolate({
    inputRange: [-300, -60, 0],
    outputRange: [0, 0, 20],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      style={[
        styles.wrapper,
        isDragging && styles.dragging,
      ]}
      {...swipePanResponder.panHandlers}
    >
      {/* Delete background / indicator */}
      <Animated.View pointerEvents="none" style={[styles.deleteIndicator, { opacity: deleteOpacity }] }>
        <Feather name="trash-2" size={20} color="#FF6B6B" />
      </Animated.View>

      <Animated.View
        style={[
          styles.container,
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
        {/* Main clickable content - keep Pressable so taps still work */}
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
          {...dragPanResponder.panHandlers}
        >
          <View style={styles.dragBar} />
          <View style={styles.dragBar} />
          <View style={styles.dragBar} />
        </View>

      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'transparent',
    marginBottom: 2,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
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
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    borderRadius: 8,
  },
});
