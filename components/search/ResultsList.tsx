import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import type { SearchItem } from '../../app/(tabs)/search/hooks/useSearch';

export default function ResultsList({ items, onPress }: { items: SearchItem[]; onPress?: (i: SearchItem) => void }) {
  return (
    <View>
      {items.length === 0 && <Text style={{ color: '#888', textAlign: 'center', marginTop: 20 }}>No se encontraron resultados</Text>}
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
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  img: { width: 50, height: 50, borderRadius: 50 },
  placeholder: { width: 50, height: 50, borderRadius: 50, backgroundColor: '#222' },
  title: { color: '#fff', fontSize: 15 },
  sub: { color: '#bbb', fontSize: 12 },
});
