import React from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';

interface PublicPlaylistsSectionProps {
  playlists?: any[]; // TODO: Define proper type
  isLoading?: boolean;
  onViewAll?: () => void;
}

export const PublicPlaylistsSection = ({ 
  playlists = [], 
  isLoading = true,
  onViewAll 
}: PublicPlaylistsSectionProps) => {
  const renderSkeleton = () => (
    <View style={styles.playlistCard}>
      <View style={[styles.playlistImage, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
        <Feather name="music" size={32} color="rgba(255, 255, 255, 0.3)" />
      </View>
      <View style={styles.playlistInfo}>
        <View style={[styles.skeletonLine, { width: '80%', height: 14, marginBottom: 4, backgroundColor: 'rgba(255, 255, 255, 0.15)' }]} />
        <View style={[styles.skeletonLine, { width: '60%', height: 12, backgroundColor: 'rgba(255, 255, 255, 0.12)' }]} />
      </View>
    </View>
  );

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionTitle}>Playlists Públicas</AppText>
        <TouchableOpacity onPress={onViewAll}>
          <AppText style={styles.seeAllText}>Ver todo</AppText>
        </TouchableOpacity>
      </View>
      <FlatList
        // data={isLoading ? [1, 2, 3, 4, 5] : playlists}
        data={playlists.length > 0 ? playlists : [1, 2, 3, 4, 5]}
        renderItem={renderSkeleton}
        keyExtractor={(item, index) => `playlist-${index}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
        snapToInterval={160}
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
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  seeAllText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 100,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  horizontalList: {
    paddingHorizontal: 16,
  },
  playlistCard: {
    width: 140,
    marginRight: 12,
  },
  playlistImage: {
    width: 140,
    height: 140,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  playlistInfo: {
    paddingHorizontal: 4,
  },
  skeletonLine: {
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginBottom: 4,
  },
});
