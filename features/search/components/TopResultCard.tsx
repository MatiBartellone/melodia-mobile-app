import React from 'react';
import { View, Text, StyleSheet, Pressable, ImageBackground } from 'react-native';
import ResultsList from './ResultsList';
import { SearchItem } from '../types';

export default function TopResultCard({
  item,
  onPress,
}: {
  item: SearchItem;
  onPress: (item: SearchItem) => void;
}) {
  const isDisabled = item.type === 'song' && item.metadata?.statusLabel === 'Programada';
  
  return (
    <Pressable 
      onPress={isDisabled ? undefined : () => onPress(item)} 
      style={[styles.container, isDisabled && { opacity: 0.6 }]}
      disabled={isDisabled}
    >
      <ImageBackground
        source={require('@/assets/images/background-tab.jpg')}
        imageStyle={styles.bgImage}
        style={styles.bg}
      >
        <View style={styles.overlay} />

        <View style={styles.badge}>
          <Text style={styles.badgeText}>MEJOR RESULTADO</Text>
        </View>

        <View style={styles.topCard}>
            <ResultsList items={[item]} onPress={onPress}/>
        </View>
      </ImageBackground>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topCard: {
    paddingHorizontal: 10,
    marginTop: 33,
  },
  container: {
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#c2a1ffff',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 3,
  },
  bg: {
    minHeight: 96,
    justifyContent: 'flex-end',
  },
  bgImage: { borderRadius: 12 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#7b48d2ff',
  },
  badgeText: { color: '#fffffff1', fontWeight: '600', fontSize: 12, letterSpacing: 0.6 },
});
