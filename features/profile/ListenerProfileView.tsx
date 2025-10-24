import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useUser } from '@/context/user-context';
import { metricsService } from '@/services/metricsService';
import { RecentUserEvent } from '@/types/activity';
import { ProfileHeader, BioSection, SavedSongsSection, PublicPlaylistsSection } from '.';
import { COLORS } from '@/constants/colors';

interface ListenerProfileViewProps {
  user: ReturnType<typeof useUser>['user'];
  insets: any;
  onBack: () => void;
  onAction: () => void;
  onMoreOptions: () => void;
  isOwnProfile: boolean;
}

export default function ListenerProfileView({
  user,
  insets,
  onBack,
  onAction,
  onMoreOptions,
  isOwnProfile,
}: ListenerProfileViewProps) {
  const router = useRouter();
  const [recentActivity, setRecentActivity] = useState<RecentUserEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRecentActivity = async () => {
      try {
        setLoading(true);
        const userId = String(user?.id || '');
        if (!userId) {
          setError("ID de usuario no válido");
          return;
        }
        const data = await metricsService.getUserActivity(userId);
        setRecentActivity(data.events || []);
        setError(null);
      } catch (err) {
        console.error("Error fetching recent activity:", err);
        setError("No se pudo cargar la actividad reciente");
        setRecentActivity([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentActivity();
  }, [user?.id]);

  const goToFollowers = () => 
    router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followers`);
    
  const goToFollowed = () => 
    router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followed`);

  return (
    <View style={styles.container}>
      <ProfileHeader
        user={user}
        insets={insets}
        onBack={onBack}
        onAction={onAction}
        onMoreOptions={onMoreOptions}
        isOwnProfile={isOwnProfile}
        followingCount={user.followingCount || 0}
        followersCount={user.followersCount || 0}
        onPressFollowers={goToFollowers}
        onPressFollowing={goToFollowed}
      />

      <ScrollView 
        style={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <BioSection bio={user.bio} />
        
        <SavedSongsSection 
          isLoading={loading}
          songs={recentActivity} // TODO: Canciones reales
        />
        
        <PublicPlaylistsSection 
          isLoading={loading}
          playlists={[]} // TODO: Playlists reales
          onViewAll={() => {}} // TODO: Implementar ver todas las playlists
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  contentContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingBottom: 20,
  },
  scrollContent: {
    padding: 8,
    paddingTop: 0,
  },
});
