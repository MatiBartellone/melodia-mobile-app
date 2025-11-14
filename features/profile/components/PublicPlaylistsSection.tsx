import React from 'react';
import { View, Image, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { MusicalNoteIcon } from '@/utils/icons';
import { useRouter } from 'expo-router';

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
  const router = useRouter();  
  const publicPlaylists = (playlists || []).filter((p: any) => p?.public === true);
  
  const handlePlaylistPress = (playlist: any) => {
    router.push({
      pathname: "/(tabs)/library/[playlistId]",
      params: { playlistId: playlist.id },
    });
  };

  const renderSkeleton = () => (
    <View style={styles.playlistCard}>
      <View style={[styles.playlistImage, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
        <MusicalNoteIcon size={56} color="rgba(255, 255, 255, 0.3)" />
      </View>
      <View style={styles.playlistInfo}>
        <View style={[styles.skeletonLine, { width: '80%', height: 14, marginBottom: 4, backgroundColor: 'rgba(255, 255, 255, 0.15)' }]} />
        <View style={[styles.skeletonLine, { width: '60%', height: 12, backgroundColor: 'rgba(255, 255, 255, 0.12)' }]} />
      </View>
    </View>
  );

  const renderPlaylist = ({ item }: { item: any }) => (
    <TouchableOpacity onPress={() => handlePlaylistPress(item)}>
      <View style={styles.playlistCard}>
          {/* Aquí iría la imagen de la playlist */}
          {item.frontpage_image_url ? (
            <Image
              source={{ uri: item.frontpage_image_url }}
              style={styles.playlistImage}
            />
          ) : (
            <View style={[styles.playlistImage, { backgroundColor: 'rgba(255, 255, 255, 0.1)' }]}>
              <MusicalNoteIcon size={56} color="rgba(255, 255, 255, 0.5)" />
            </View>
          )}
        <View style={styles.playlistInfo}>
          <AppText style={{ color: COLORS.textPrimary, fontSize: 14, fontWeight: 'bold' }}>{item.name}</AppText>
          <AppText style={{ color: COLORS.textSecondary, fontSize: 12 }}>{item.cant_songs} canciones</AppText>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <AppText weight="bold" style={styles.sectionTitle}>Playlists públicas</AppText>
        { publicPlaylists.length > 0 && onViewAll && (
          <TouchableOpacity onPress={onViewAll}>
            <AppText style={styles.seeAllText}>Ver todo</AppText>
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={isLoading ? [1, 2, 3, 4, 5] : publicPlaylists}
        // data={playlists.length > 0 ? playlists : [1, 2, 3, 4, 5]}
        renderItem={isLoading ? renderSkeleton : renderPlaylist}
        keyExtractor={(item, index) => `playlist-${index}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
        snapToInterval={160}
        decelerationRate="fast"
      />
      { publicPlaylists.length === 0 && !isLoading && (
        <View style={{ paddingHorizontal: 16 }}>
          <AppText style={{ color: COLORS.textSecondary, fontSize: 14 }}>
            Este usuario no ha hecho públicas sus playlists.
          </AppText>
        </View>
      ) }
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
