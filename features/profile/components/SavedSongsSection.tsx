import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';

interface SavedSongsSectionProps {
  songs?: any[]; // TODO: Define proper type
  isLoading?: boolean;
}

export const SavedSongsSection = ({ 
  songs = [], 
  isLoading = true 
}: SavedSongsSectionProps) => {
  const renderSkeleton = () => (
    <View style={styles.songCard}>
      <View style={[styles.songImage, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
        <Feather name="music" size={24} color="rgba(255, 255, 255, 0.3)" />
      </View>
      <View style={[styles.songInfo, { flex: 1 }]}>
        <View style={[styles.skeletonLine, { width: '80%', height: 16, marginBottom: 6, backgroundColor: 'rgba(255, 255, 255, 0.15)' }]} />
        <View style={[styles.skeletonLine, { width: '60%', height: 14, backgroundColor: 'rgba(255, 255, 255, 0.12)' }]} />
      </View>
    </View>
  );

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionTitle}>Canciones guardadas recientemente</AppText>
      </View>
      <FlatList
        data={isLoading ? [1, 2, 3, 4, 5] : songs}
        renderItem={renderSkeleton}
        keyExtractor={(item, index) => `song-${index}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
        snapToInterval={200}
        decelerationRate="fast"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  seeAllText: {
    color: COLORS.primary,
    fontSize: 14,
  },
  horizontalList: {
    paddingRight: 16,
  },
  songCard: {
    width: 180,
    height: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    marginRight: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  songImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  songInfo: {
    flex: 1,
  },
  skeletonLine: {
    borderRadius: 4,
  },
});
