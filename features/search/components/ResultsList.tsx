import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Animated, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/colors';
import { Swipeable } from 'react-native-gesture-handler';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import type { SearchItem } from '../types';
import { MusicalNoteIcon } from '@/utils/icons';

type ResultsListProps = {
  items: SearchItem[];
  onPress?: (i: SearchItem) => void;
  renderRight?: (i: SearchItem) => React.ReactNode;
  onAdd?: (i: SearchItem) => void;
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ResultsList({ items, onPress, renderRight, onAdd }: ResultsListProps) {
  // Toast state
  const [showToast, setShowToast] = React.useState(false);
  const toastOpacity = React.useRef(new Animated.Value(0)).current;
  const toastTranslateY = React.useRef(new Animated.Value(50)).current;

  // Show toast animation
  const showToastMessage = () => {
    setShowToast(true);
    
    Animated.parallel([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(toastTranslateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Hide after 2.5 seconds
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(toastTranslateY, {
          toValue: 50,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setShowToast(false);
      });
    }, 2500);
  };

  const getImageBorderRadius = (type: string) => {
    if (type === 'listener' || type === 'artist') return 50;
    return 5;
  };

  // RowItem is a small component so we can use hooks (ref) per row
  function RowItem({ item }: { item: SearchItem }) {
    const swipeRef = React.useRef<Swipeable | null>(null);
    const borderRadius = getImageBorderRadius(item.type ?? '');
    const canPlay = item.type !== 'song' || (item.type === 'song' && item.metadata?.canPlay);
    const canAdd = (item?.type === 'song') && canPlay;

    // If the item cannot be added to queue, render a plain row without swipe
    if (!canAdd) {
      const hasStatus = item.metadata?.statusLabel;
      // Solo las canciones programadas (no anticipadas) deben verse deshabilitadas
      const isScheduledSong = item.type === 'song' && !canPlay && item.metadata?.statusLabel === 'Programada';
      const isAnticipated = canPlay && item.metadata?.statusLabel === 'Anticipada';
      
      return (
        <TouchableOpacity 
          style={[
            s.row,
            isScheduledSong && {
              opacity: 0.6, // Solo reducir opacidad para canciones programadas no anticipadas
            }
          ]} 
          onPress={canPlay ? () => onPress?.(item) : undefined}
          disabled={!canPlay}
        >
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={[s.img, { borderRadius }]}
            />
          ) : (
            <View style={[s.placeholder, { borderRadius }]}> 
              {item.type === 'playlist' ? (
                <MusicalNoteIcon size={28} color="#fff" />
              ) : (
                <Text style={s.placeholderLetter}>{(item.title || '—')[0]?.toUpperCase() ?? '—'}</Text>
              )}
            </View>
          )}
          <View style={{ marginLeft: 10, flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Text style={[s.title, isScheduledSong && { color: '#555' }]} numberOfLines={1}>
                {item.title ?? '—'}
              </Text>
              {item.hasVideo && (
                <MaterialCommunityIcons name="video" size={16} color={COLORS.secondary} style={{ marginLeft: 6 }} />
              )}
              {hasStatus && (
                <View style={[
                  s.statusBadge,
                  isAnticipated ? s.anticipatedBadge : s.scheduledBadge
                ]}>
                  <Text style={s.statusText}>
                    {item.metadata?.statusLabel}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[s.sub, isScheduledSong && { color: '#555' }]} numberOfLines={1}>
              {item.subtitle ?? '—'}
            </Text>
          </View>
          {renderRight ? <View style={s.rightContainer}>{renderRight(item)}</View> : null}
        </TouchableOpacity>
      );
    }

    return (
      <Swipeable
        ref={swipeRef}
        overshootLeft={false} // Prevent overshooting
        overshootRight={false} // Prevent overshooting on the right too
        leftThreshold={80} // Trigger action at 80px
        rightThreshold={0} // No right swipe
        friction={2} // Make it harder to swipe (limits distance)
        useNativeAnimations={true}
        onSwipeableLeftOpen={() => {
          // when user swipes right far enough, treat as "add to queue" and close
          try {
            onAdd?.(item);
            // Show toast message
            showToastMessage();
            // subtle haptic feedback
            Haptics.selectionAsync();
          } catch (e) {
            console.warn('onAdd error', e);
          }
          // close immediately (Swipeable.close handles animation)
          swipeRef.current?.close();
        }}
        renderLeftActions={(progressAnimatedValue, dragAnimatedValue) => {
          const translateX = dragAnimatedValue.interpolate({
            inputRange: [0, 80, 80], // Clamp at 80px
            outputRange: [-80, 0, 0],
            extrapolate: 'clamp',
          });

          const scale = progressAnimatedValue.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1],
            extrapolate: 'clamp',
          });

          return (
            <View style={s.leftActionContainer}>
              <Animated.View 
                style={[
                  s.leftAction,
                  {
                    transform: [{ translateX }],
                  }
                ]}
              >
                <Feather name="plus" size={18} color="#000" />
              </Animated.View>
            </View>
          );
        }}
      >
        <TouchableOpacity 
          style={[
            s.row,
            !canPlay && {
              opacity: 0.6, // Solo reducir opacidad para deshabilitado
            }
          ]} 
          onPress={canPlay ? () => onPress?.(item) : undefined}
          disabled={!canPlay}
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
        </TouchableOpacity>
      </Swipeable>
    );
  }

  return (
    <View style={{ position: 'relative' }}>
      {items.length === 0 && <Text style={{ color: '#888', textAlign: 'center', marginTop: 20 }}>No se encontraron resultados</Text>}
      {items.map((item) => (
        <RowItem key={item.id} item={item} />
      ))}
      
      {/* Toast Message */}
      {showToast && (
        <Animated.View 
          style={[
            s.toast,
            {
              opacity: toastOpacity,
              transform: [{ translateY: toastTranslateY }],
            }
          ]}
        >
          <Feather name="check" size={16} color="#000" style={{ marginRight: 8 }} />
          <Text style={s.toastText}>
            Se agregó a la cola de reproducción
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  img: { width: 50, height: 50 },
  placeholder: { width: 50, height: 50, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  placeholderLetter: { color: '#fff', fontSize: 24, fontWeight: '400' },
  title: { color: '#fff', fontSize: 16, marginTop: -1 },
  sub: { color: '#bbb', fontSize: 13, marginBottom: -1 },
  rightContainer: { marginLeft: 12, justifyContent: 'center', alignItems: 'center' },
  leftActionContainer: {
    width: 80, // Fixed width instead of flex: 1
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftAction: { 
    backgroundColor: COLORS.secondary,
    justifyContent: 'center', 
    alignItems: 'center',
    width: 80,
    height: '100%',
    borderRadius: 8,
    marginVertical: 4,
  },
  toast: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1000,
    elevation: 5, // Android shadow
    shadowColor: '#000', // iOS shadow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  toastText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  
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