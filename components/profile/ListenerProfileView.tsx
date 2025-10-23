import React, { useEffect, useState } from "react";
import { View, TouchableOpacity, Image, Animated, StyleSheet, ScrollView, FlatList, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AppText from "@/components/AppText";
import FollowButton from "@/components/buttons/FollowButton";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import { metricsService } from "@/services/metricsService";
import { RecentUserEvent } from "@/types/activity";

interface ListenerProfileViewProps {
  user: ReturnType<typeof useUser>['user'];
  insets: any;
  onBack: () => void;
  onAction: () => void;
  onMoreOptions: () => void;
  isOwnProfile: boolean;
}

const PROFILE_SIZE = 120;

export default function ListenerProfileView({
  user,
  insets,
  onBack,
  onAction,
  onMoreOptions,
  isOwnProfile
}: ListenerProfileViewProps) {
  const router = useRouter();
  const followingCount = user.followingCount;
  const followersCount = user.followersCount;
  const firstLetter = user.username ? user.username[0].toUpperCase() : "?";
  const [recentActivity, setRecentActivity] = useState<RecentUserEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch recent activity
  useEffect(() => {
    const fetchRecentActivity = async () => {
      try {
        setLoading(true);
        // Ensure user.id is a string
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

  const goToFollowers = () => router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followers`);
  const goToFollowed = () => router.push(`/(tabs-alt)/followers-list?userId=${user.id}&type=followed`);

  return (
    <View style={styles.container}>
      {/* Header principal */}
      <LinearGradient
        colors={[COLORS.tertiary, COLORS.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.headerContainer, { paddingTop: insets.top }]}
      >
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.profileContent}>
          <View style={styles.profileImageContainer}>
            {user.profilePhoto ? (
              <Image
                source={{ uri: user.profilePhoto }}
                style={styles.profileImage}
              />
            ) : (
              <View style={styles.profileAvatar}>
                <AppText style={styles.avatarText}>{firstLetter}</AppText>
              </View>
            )}
          </View>

          <View style={styles.userInfo}>
            <AppText weight="bold" style={styles.username}>
              {user.username || "Usuario"}
            </AppText>
            <View style={styles.followInfoContainer}>
              <TouchableOpacity onPress={goToFollowed} style={styles.followInfoContainer}>
                <AppText weight="medium" style={styles.followNumber}>
                  {followingCount}
                </AppText>
                <AppText style={styles.followText}> Seguidos ･ </AppText>
              </TouchableOpacity>
              <TouchableOpacity onPress={goToFollowers} style={styles.followInfoContainer}>
                <AppText weight="medium" style={styles.followNumber}>
                  {followersCount}
                </AppText>
                <AppText style={styles.followText}> Seguidores</AppText>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <FollowButton
            isOwnProfile={isOwnProfile}
            isFollowing={user.isFollowing}
            onPress={onAction}
          />

          <TouchableOpacity onPress={onMoreOptions} style={styles.moreBtn}>
            <Feather
              name="more-vertical"
              size={20}
              color={COLORS.textPrimary}
            />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Contenido de perfil */}
      <ScrollView 
        style={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Sección de Biografía */}
        {user.bio && (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <AppText style={styles.sectionTitle}>Biografía</AppText>
            </View>
            <View style={styles.bioContainer}>
              <AppText style={styles.bioText}>
                {user.bio}
              </AppText>
            </View>
          </View>
        )}

        {/* Sección de Canciones Guardadas */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <AppText style={styles.sectionTitle}>Canciones guardadas recientemente</AppText>
          </View>
          <FlatList
            data={[1, 2, 3, 4, 5]}
            renderItem={({ item, index }) => (
              <View style={styles.songCard}>
                <View style={[styles.songImage, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
                  <Feather name="music" size={24} color="rgba(255, 255, 255, 0.3)" />
                </View>
                <View style={[styles.songInfo, { flex: 1 }]}>
                  <View style={[styles.skeletonLine, { width: '80%', height: 16, marginBottom: 6, backgroundColor: 'rgba(255, 255, 255, 0.15)' }]} />
                  <View style={[styles.skeletonLine, { width: '60%', height: 14, backgroundColor: 'rgba(255, 255, 255, 0.12)' }]} />
                </View>
              </View>
            )}
            keyExtractor={(item, index) => `song-skeleton-${index}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            snapToInterval={200}
            decelerationRate="fast"
          />
        </View>

        {/* Sección de Playlists Públicas */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <AppText style={styles.sectionTitle}>Playlists Públicas</AppText>
            <TouchableOpacity>
              <AppText style={styles.seeAllText}>Ver todo</AppText>
            </TouchableOpacity>
          </View>
          <FlatList
            data={[1, 2, 3, 4, 5]}
            renderItem={({ item, index }) => (
              <View style={styles.playlistCard}>
                <View style={[styles.playlistImage, { backgroundColor: 'rgba(255, 255, 255, 0.05)' }]}>
                  <Feather name="music" size={32} color="rgba(255, 255, 255, 0.3)" />
                </View>
                <View style={styles.playlistInfo}>
                  <View style={[styles.skeletonLine, { width: '80%', height: 14, marginBottom: 4, backgroundColor: 'rgba(255, 255, 255, 0.15)' }]} />
                  <View style={[styles.skeletonLine, { width: '60%', height: 12, backgroundColor: 'rgba(255, 255, 255, 0.12)' }]} />
                </View>
              </View>
            )}
            keyExtractor={(item, index) => `playlist-skeleton-${index}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            snapToInterval={160} // Ancho de la tarjeta + margen
            decelerationRate="fast"
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background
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
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  stickyHeaderGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  stickyBackBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  stickyHeaderTitle: {
    flex: 1,
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
  },
  stickyRightSpace: {
    width: 40,
  },

  // Estilos para oyentes (originales)
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
    marginBottom: 20,
  },
  profileContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  profileImageContainer: {
    marginRight: 16,
  },
  profileImage: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
  },
  profileAvatar: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 48,
    fontWeight: "bold",
  },
  userInfo: {
    flex: 1,
    marginLeft: 0,
    justifyContent: 'center',
  },
  username: {
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  bioText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  bioContainer: {
    paddingHorizontal: 16,
  },
  followInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  followNumber: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  followText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  moreBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionContainer: {
    marginBottom: 24
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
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
    paddingVertical: 8,
  },
  songCard: {
    width: 200,
    marginRight: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  songImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  songInfo: {
    flex: 1,
  },
  songTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  songArtist: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  skeletonLine: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  playlistCard: {
    width: 140,
    marginRight: 16,
  },
  playlistImage: {
    width: 140,
    height: 140,
    borderRadius: 8,
    marginBottom: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistInfo: {
    width: '100%',
    paddingHorizontal: 4,
  },
  playlistTitle: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  playlistTracks: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});