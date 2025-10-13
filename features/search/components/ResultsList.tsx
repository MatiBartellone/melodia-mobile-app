import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/colors';
import { Swipeable } from 'react-native-gesture-handler';
import type { SearchItem } from '../types';

export default function ResultsList({ items, onPress, onAdd }: { items: SearchItem[]; onPress?: (i: SearchItem) => void; onAdd?: (i: SearchItem) => void }) {

  const getImageBorderRadius = (type: string) => {
    if (type === 'profile' || type === 'artist') return 50;
    return 5;
  };

  // RowItem is a small component so we can use hooks (ref) per row
  function RowItem({ item }: { item: SearchItem }) {
    const swipeRef = React.useRef<Swipeable | null>(null);
    const borderRadius = getImageBorderRadius(item.type ?? '');
    const canAdd = (item?.type === 'song');

    // If the item cannot be added to queue, render a plain row without swipe
    if (!canAdd) {
      return (
        <TouchableOpacity style={s.row} onPress={() => onPress?.(item)}>
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={[s.img, { borderRadius }]}
            />
          ) : (
            <View style={[s.placeholder, { borderRadius }]} />
          )}
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={s.title}>{item.title ?? '—'}</Text>
            <Text style={s.sub}>{item.subtitle ?? '—'}</Text>
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <Swipeable
        ref={swipeRef}
        onSwipeableLeftOpen={() => {
          // when user swipes right far enough, treat as "add to queue" and close
          try {
            onAdd?.(item);
            // subtle haptic feedback
            Haptics.selectionAsync();
          } catch (e) {
            console.warn('onAdd error', e);
          }
          // close immediately (Swipeable.close handles animation)
          swipeRef.current?.close();
        }}
        renderLeftActions={() => (
          // minimal visual feedback (no text) — colored background like Spotify
          <View style={s.leftAction} />
        )}
      >
        <TouchableOpacity style={s.row} onPress={() => onPress?.(item)}>
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={[s.img, { borderRadius }]}
            />
          ) : (
            <View style={[s.placeholder, { borderRadius }]} />
          )}
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={s.title}>{item.title ?? '—'}</Text>
            <Text style={s.sub}>{item.subtitle ?? '—'}</Text>
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  }

  return (
    <View>
      {items.length === 0 && <Text style={{ color: '#888', textAlign: 'center', marginTop: 20 }}>No se encontraron resultados</Text>}
      {items.map((item) => (
        <RowItem key={item.id} item={item} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  img: { width: 50, height: 50 },
  placeholder: { width: 50, height: 50, backgroundColor: '#222' },
  title: { color: '#fff', fontSize: 16, marginTop: -1 },
  sub: { color: '#bbb', fontSize: 13, marginBottom: -1 },
  leftAction: { backgroundColor: COLORS.secondary, justifyContent: 'center', paddingHorizontal: 20 },
  leftActionText: { color: '#000', fontWeight: '700' },
});