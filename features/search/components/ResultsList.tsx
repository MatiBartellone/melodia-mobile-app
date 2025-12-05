import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Animated, Dimensions, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/colors';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import type { SearchItem } from '../types';
import { MusicalNoteIcon } from '@/utils/icons';

type ResultsListProps = {
  items: SearchItem[];
  onPress?: (i: SearchItem) => void;
  renderRight?: (i: SearchItem) => React.ReactNode;
  onAdd?: (i: SearchItem) => void;
  onShowToast?: () => void;
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ResultsList({ items, onPress, renderRight, onAdd, onShowToast }: ResultsListProps) {

  const getImageBorderRadius = (type: string) => {
    if (type === 'listener' || type === 'artist') return 50;
    return 5;
  };

  // RowItem is a small component so we can use hooks (ref) per row
  function RowItem({ item }: { item: SearchItem }) {
    const borderRadius = getImageBorderRadius(item.type ?? '');
    const canPlay = item.type !== 'song' || (item.type === 'song' && item.metadata?.canPlay);
    const canAdd = (item?.type === 'song') && canPlay;

    // PanResponder state
    const translateX = useRef(new Animated.Value(0)).current;
    const swipeThreshold = 80;

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10,
        onPanResponderMove: (_, g) => {
          // Only allow swiping right (positive dx)
          if (g.dx > 0) {
            translateX.setValue(Math.min(g.dx, swipeThreshold * 1.5));
          }
        },
        onPanResponderRelease: (_, g) => {
          if (g.dx > swipeThreshold) {
            // Trigger add action
            try {
              onAdd?.(item);
              onShowToast?.();
              Haptics.selectionAsync();
            } catch (e) {
              console.warn('onAdd error', e);
            }
            // Animate back
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
            }).start();
          } else {
            // Spring back
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
            }).start();
          }
        },
      })
    ).current;

    const renderRowContent = () => (
      <TouchableOpacity
        style={[
          s.row,
          !canPlay && {
            opacity: 0.6,
          }
        ]}
        onPress={canPlay ? () => onPress?.(item) : undefined}
        disabled={!canPlay}
        activeOpacity={0.7}
      >
        {item.image ? (
          <Image
            source={{ uri: item.image }}
            style={[s.img, { borderRadius }]}
          />
        ) : (
          <View style={[s.placeholder, { borderRadius }]}>
            {item.type === 'playlist' ? (
              <Feather name="music" size={20} color="#fff" />
            ) : (
              <Text style={s.placeholderLetter}>{(item.title || '—')[0]?.toUpperCase() ?? '—'}</Text>
            )}
          </View>
        )}
        <View style={{ marginLeft: 10, flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <Text style={[s.title, (item.type === 'song' && !canPlay) && { color: '#555' }]} numberOfLines={1}>
              {item.title ?? '—'}
            </Text>
            {item.hasVideo && (
              <MaterialCommunityIcons name="video" size={16} color={COLORS.secondary} style={{ marginLeft: 6 }} />
            )}
            {item.metadata?.statusLabel && (
              <View style={[
                s.statusBadge,
                item.metadata?.statusLabel === 'Anticipada' ? s.anticipatedBadge : s.scheduledBadge
              ]}>
                <Text style={s.statusText}>
                  {item.metadata.statusLabel}
                </Text>
              </View>
            )}
          </View>
          <Text style={[s.sub, (item.type === 'song' && !canPlay) && { color: '#555' }]} numberOfLines={1}>
            {item.subtitle ?? '—'}
          </Text>
        </View>
        {renderRight ? <View style={s.rightContainer}>{renderRight(item)}</View> : null}
      </TouchableOpacity>
    );

    if (!canAdd) {
      return renderRowContent();
    }

    return (
      <View style={s.wrapper}>
        {/* Background Actions */}
        <View style={s.actionsContainer}>
          <View style={s.leftAction}>
            <Feather name="plus" size={24} color="#fff" />
          </View>
        </View>

        {/* Swipeable Content */}
        <Animated.View
          style={[s.swipeableContent, { transform: [{ translateX }] }]}
          {...panResponder.panHandlers}
        >
          {renderRowContent()}
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={{ position: 'relative' }}>
      {items.length === 0 && <Text style={{ color: '#888', textAlign: 'center', marginTop: 20 }}>No se encontraron resultados</Text>}
      {items.map((item) => (
        <RowItem key={item.id} item={item} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    position: "relative",
    overflow: "hidden",
  },
  actionsContainer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    alignItems: "center",
  },
  leftAction: {
    backgroundColor: COLORS.secondary,
    height: "100%",
    width: "50%", // Enough to cover the swipe area
    justifyContent: "flex-start",
    alignItems: "center",
    flexDirection: "row",
    paddingHorizontal: 24,
  },
  swipeableContent: {
    backgroundColor: COLORS.background,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16 },
  img: { width: 50, height: 50 },
  placeholder: { width: 50, height: 50, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  placeholderLetter: { color: '#fff', fontSize: 24, fontWeight: '400' },
  title: { color: '#fff', fontSize: 16, marginTop: -1 },
  sub: { color: '#bbb', fontSize: 13, marginBottom: -1 },
  rightContainer: { marginLeft: 12, justifyContent: 'center', alignItems: 'center' },

  // Status badge styles (matching TrackItem design)
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  scheduledBadge: {
    backgroundColor: "#555",
  },
  anticipatedBadge: {
    backgroundColor: COLORS.primary,
  },
  statusText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
});