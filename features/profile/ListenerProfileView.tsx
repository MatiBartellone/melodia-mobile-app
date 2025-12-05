import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@/context/user-context';
import { metricsService } from '@/services/metricsService';
import { playlistService } from '@/services/playlistService';
import { RecentUserEvent } from '@/types/activity';
import { ProfileHeader, BioSection, SavedSongsSection, PublicPlaylistsSection, RecentFollowsSection } from '.';
import { COLORS } from '@/constants/colors';
import { usersService } from '@/services/usersService';
import catalogService from '@/services/catalogService';
import { Song } from '@/types/song';
import { TAB_BAR_HEIGHT, PLAYER_BAR_HEIGHT, PLAYER_BAR_OFFSET, EXTRA_SPACE } from '@/constants/layout';
import { usePlayerManager } from '@/hooks/usePlayerManager';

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
  const safeAreaInsets = useSafeAreaInsets();
  const player = usePlayerManager();
  const [recentActivity, setRecentActivity] = useState<RecentUserEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<any[]>([]);
  const [followIds, setFollowIds] = useState<Set<string>>(new Set());
  const [follows, setFollows] = useState<Map<string, any>>(new Map());
  const [followsLoading, setFollowsLoading] = useState<boolean>(true);
  const [playlistsLoading, setPlaylistsLoading] = useState<boolean>(true);
  const [playlistsError, setPlaylistsError] = useState<string | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [songsLoading, setSongsLoading] = useState<boolean>(true);
  const [songIds, setSongIds] = useState<Set<string>>(new Set());

  const bottomPadding = safeAreaInsets.bottom + TAB_BAR_HEIGHT + PLAYER_BAR_OFFSET + PLAYER_BAR_HEIGHT + EXTRA_SPACE;

  useEffect(() => {
    const fetchRecentActivity = async () => {
      try {
        setLoading(true);
        const userId = String(user?.id || '');
        if (!userId) {
          setError("ID de usuario no válido");
          return;
        }
        const followsData = await metricsService.getUserActivity(userId, 'follow_user');
        const follows = followsData.events.map(event => event.target_id || '');
        setFollowIds(new Set(follows));

        const songsData = await metricsService.getUserActivity(userId, 'save_song');
        const songs = songsData.events.map(event => event.song_id || '');
        setSongIds(new Set(songs));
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

  useEffect(() => {
    const fetchSongs = async () => {
      try {
        setSongsLoading(true);
        const songsDetails = await catalogService.getSongsByIds(Array.from(songIds));
        setSongs(songsDetails || []);
      } catch (err) {
        console.error("Error fetching saved songs:", err);
        setError("No se pudieron cargar las canciones guardadas");
        setRecentActivity([]);
      } finally {
        setSongsLoading(false);
      }
    }

    fetchSongs();
  }, [songIds]);

  useEffect(() => {
    const fetchUsers = async () => {
      setFollows(new Map());
      try {
        setFollowsLoading(true);
        followIds.forEach(async (id) => {
          const user = await usersService.fetchUserById(id);
          setFollows(prev => new Map(prev.set(id, user)));
        });
      } catch (err) {
        console.error('Error fetching users for profile:', err);
        setError('No se pudieron cargar los usuarios');
        setFollows(new Map());
      } finally {
        setFollowsLoading(false);
      }
    }

    fetchUsers();
  }, [followIds]);

  useEffect(() => {
    const fetchPlaylists = async () => {
      try {
        setPlaylistsLoading(true);
        setPlaylistsError(null);
        // Use empty query to list playlists; mine=true when viewing own profile
        const res = await playlistService.searchPlaylists('', undefined, 1, 100, isOwnProfile);
        const playlists = res.playlists.filter(playlist => playlist.owner_id === user?.id);
        setPlaylists(playlists || []);
      } catch (err) {
        console.error('Error fetching playlists for profile:', err);
        setPlaylistsError('No se pudieron cargar las playlists');
        setPlaylists([]);
      } finally {
        setPlaylistsLoading(false);
      }
    };

    fetchPlaylists();
  }, [user?.id, isOwnProfile]);

  const goToFollowers = () =>
    router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followers`);

  const goToFollowed = () =>
    router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followed`);

  const handleSongPress = async (song: Song) => {
    try {
      if (player.isReady) {
        await player.playSongById(song.id, 'perfil guardados');
      }
    } catch (err) {
      console.warn('Failed to play song from profile:', err);
    }
  };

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
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
      >
        <BioSection bio={user.bio} />

        <SavedSongsSection
          isLoading={loading || songsLoading}
          songs={songs}
          onSongPress={handleSongPress}
        />

        <PublicPlaylistsSection
          isLoading={playlistsLoading}
          playlists={playlists}
        />

        <RecentFollowsSection
          isLoading={followsLoading}
          users={follows}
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
  },
  scrollContent: {
    padding: 8,
    paddingTop: 0,
  },
});
