import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import type { SearchItem } from '../types';

type ResultsListProps = {
  items: SearchItem[];
  onPress?: (i: SearchItem) => void;
  renderRight?: (i: SearchItem) => React.ReactNode;
};

export default function ResultsList({ items, onPress, renderRight }: ResultsListProps) {

  const getImageBorderRadius = (type: string) => {
    if (type === 'profile' || type === 'artist') return 50;
    return 5;
  };

  return (
    <View>
      {items.length === 0 && <Text style={{ color: '#888', textAlign: 'center', marginTop: 20 }}>No se encontraron resultados</Text>}
      {items.map((item) => {
        const borderRadius = getImageBorderRadius(item.type ?? '');
        return (
          <TouchableOpacity key={item.id} style={s.row} onPress={() => onPress?.(item)}>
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
            {renderRight ? <View style={s.rightContainer}>{renderRight(item)}</View> : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  img: { width: 50, height: 50 },
  placeholder: { width: 50, height: 50, backgroundColor: '#222' },
  title: { color: '#fff', fontSize: 16, marginTop: -1 },
  sub: { color: '#bbb', fontSize: 13, marginBottom: -1 },
  rightContainer: { marginLeft: 12, justifyContent: 'center', alignItems: 'center' },
});