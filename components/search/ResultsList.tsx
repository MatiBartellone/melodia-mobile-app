import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import type { SearchItem } from '../../app/(tabs)/search/hooks/useSearch';

export default function ResultsList({ items, onPress }: { items: SearchItem[]; onPress?: (i: SearchItem) => void }) {
  if (!items || items.length === 0) return null;
  return (
    <View style={{ paddingHorizontal: 12 }}>
      {items.map((item) => (
        <TouchableOpacity key={item.id} style={s.row} onPress={() => onPress?.(item)}>
          {item.image ? <Image source={{ uri: item.image }} style={s.img} /> : <View style={s.placeholder} />}
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={s.title}>{item.title ?? '—'}</Text>
            <Text style={s.sub}>{item.type ?? ''}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 0.3, borderBottomColor: '#222' },
  img: { width: 52, height: 52, borderRadius: 26 },
  placeholder: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#222' },
  title: { color: '#fff', fontSize: 15, fontWeight: '600' },
  sub: { color: '#bbb', fontSize: 12, marginTop: 2 },
});
