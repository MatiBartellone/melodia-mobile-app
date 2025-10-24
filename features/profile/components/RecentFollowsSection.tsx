import React from 'react';
import { View, Text, Image, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather, FontAwesome6 } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { useRouter } from 'expo-router';

interface RecentFollowsSectionProps {
  users?: Map<string, any>;
  isLoading?: boolean;
}

function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export const RecentFollowsSection = ({ 
  users = new Map(), 
  isLoading = true,
}: RecentFollowsSectionProps) => {
  const router = useRouter();

  const handleUserPress = (user: any) => {
    router.push(`/(tabs-alt)/user/${user.id}`);
  };

  const renderSkeleton = () => (
    <View style={styles.userCard}>
      <View style={[styles.userImage, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
        <FontAwesome6 name="user-large" size={30} color="rgba(255, 255, 255, 0.3)" />
      </View>
      <View style={styles.playlistInfo}>
        <View style={[styles.skeletonLine, { width: '80%', height: 14, marginBottom: 4, backgroundColor: 'rgba(255, 255, 255, 0.15)' }]} />
        <View style={[styles.skeletonLine, { width: '60%', height: 12, backgroundColor: 'rgba(255, 255, 255, 0.12)' }]} />
      </View>
    </View>
  );

  const renderFollow = ({ item }: { item: any }) => (
    <TouchableOpacity onPress={() => handleUserPress(item)}>
      <View style={styles.userCard}>
          {item.profilePhoto ? (
            <Image
              source={{ uri: item.profilePhoto }}
              style={styles.userImage}
            />
          ) : (
            <View style={[styles.placeholder]}>
              <Text style={styles.placeholderLetter}>{(item.username || '—')[0]?.toUpperCase() ?? '—'}</Text>
            </View>
          )}
        <View style={styles.playlistInfo}>
          <AppText style={{ color: COLORS.textPrimary, fontSize: 14, fontWeight: 'bold' }}>{item.username}</AppText>
          <AppText style={{ color: COLORS.textSecondary, fontSize: 12 }}>{toTitleCase(item.role.toString())}</AppText>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionTitle}>Nuevos seguimientos</AppText>
      </View>
      <FlatList
        data={isLoading ? [1, 2, 3, 4, 5] : Array.from(users.values())}
        renderItem={isLoading ? renderSkeleton : renderFollow}
        keyExtractor={(item, index) => `playlist-${index}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
        snapToInterval={160}
        decelerationRate="fast"
      />
      { users.size === 0 && !isLoading && (
        <View style={{ paddingHorizontal: 16 }}>
          <AppText style={{ color: COLORS.textSecondary, fontSize: 14 }}>
            No hay seguimientos recientes.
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
  userCard: {
    width: 100,
    marginRight: 12,
  },
  userImage: {
    width: 100,
    height: 100,
    borderRadius: 300,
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
  placeholder: {
    width: 100, 
    height: 100, 
    borderRadius: 300, 
    backgroundColor: COLORS.tertiary, 
    justifyContent: 'center', 
    alignItems: 'center',
    marginBottom: 8
  },
  placeholderLetter: { color: '#fff', fontSize: 40, fontWeight: '400' },
});
