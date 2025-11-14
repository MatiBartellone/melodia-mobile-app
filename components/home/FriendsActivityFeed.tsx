import React, { useState, useEffect } from "react";
import { 
  View, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet, 
  Image,
  ActivityIndicator 
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { FriendActivity, ActivityFilter } from "@/types/activity";
import usersService from "@/services/usersService";
import metricsService from "@/services/metricsService";
import catalogService from "@/services/catalogService";
import { playlistService } from "@/services/playlistService";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";

const ACTIVITY_FILTERS = [
  { key: "all" as ActivityFilter, label: "Todo" },
  { key: "save_song" as ActivityFilter, label: "Favoritas" },
  { key: "follow_user" as ActivityFilter, label: "Seguidos" },
  { key: "like_song" as ActivityFilter, label: "Me gusta" },
];

// Configuración del resumen
const MAX_FRIENDS_TO_PROCESS = 10; // Máximo de amigos para procesar (performance)
const MAX_ACTIVITIES_TO_SHOW = 20;  // Máximo de actividades a mostrar

interface Props {
  userId: string;
}

const FriendsActivityFeed: React.FC<Props> = ({ userId }) => {
  const [activities, setActivities] = useState<FriendActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<ActivityFilter>("all");
  const [filteredActivities, setFilteredActivities] = useState<FriendActivity[]>([]);

  useEffect(() => {
    if (userId) {
      fetchFriendsActivity();
    }
  }, [userId]);

  useEffect(() => {
    filterActivities();
  }, [activities, activeFilter]);

  const fetchFriendsActivity = async () => {
    setLoading(true);
    try {
      // Obtener amigos (limitado para performance)
      const friends = await usersService.getFriends(userId);
      if (!friends || friends.length === 0) {
        setActivities([]);
        setLoading(false);
        return;
      }

      // Procesar solo los primeros N amigos para optimizar performance
      const friendsToProcess = friends.slice(0, MAX_FRIENDS_TO_PROCESS);
      console.log(`Procesando actividad de ${friendsToProcess.length} amigos de ${friends.length} total`);

      // Obtener actividad de cada amigo
      const friendsActivities: FriendActivity[] = [];
      
      for (const friend of friendsToProcess) {
        try {
          const activity = await metricsService.getUserActivity(friend.id);
          if (activity.events && activity.events.length > 0) {
            const friendActivities = activity.events.map(event => ({
              ...event,
              user: {
                id: friend.id,
                username: friend.username,
                profilePhoto: friend.profilePhoto,
              },
            }));
            friendsActivities.push(...friendActivities);
          }
        } catch (error) {
          console.warn(`Error fetching activity for friend ${friend.id}:`, error);
        }
      }

      // Ordenar por timestamp descendente y limitar cantidad
      friendsActivities.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      const recentActivities = friendsActivities.slice(0, MAX_ACTIVITIES_TO_SHOW);
      console.log(`Mostrando ${recentActivities.length} actividades más recientes`);

      // Enriquecer con información específica
      const enrichedActivities = await enrichActivitiesWithDetails(recentActivities);
      
      setActivities(enrichedActivities);
    } catch (error) {
      console.error("Error fetching friends activity:", error);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  // Función para enriquecer actividades con detalles específicos
  const enrichActivitiesWithDetails = async (activities: FriendActivity[]): Promise<FriendActivity[]> => {
    const enrichedActivities = await Promise.all(
      activities.map(async (activity) => {
        try {
          const enriched = { ...activity };

          // Enriquecer información de canciones
          if (activity.song_id && (activity.event_type === "save_song" || activity.event_type === "like_song")) {
            try {
              const song = await catalogService.getSongById(activity.song_id);
              enriched.songInfo = {
                title: song.title || "Canción desconocida",
                artists_names: song.artists_names || [],
                album_id: song.album_id,
              };
            } catch (error) {
              console.warn(`Error fetching song ${activity.song_id}:`, error);
            }
          }

          // Enriquecer información de usuario seguido
          if (activity.target_id && activity.event_type === "follow_user") {
            try {
              const targetUser = await usersService.fetchUserById(activity.target_id);
              enriched.targetUserInfo = {
                username: targetUser.username || "Usuario desconocido",
                profilePhoto: targetUser.profilePhoto,
              };
            } catch (error) {
              console.warn(`Error fetching user ${activity.target_id}:`, error);
            }
          }

          // Enriquecer información de playlist
          if (activity.playlist_id && activity.event_type === "save_song") {
            try {
              const playlist = await playlistService.getPlaylistById(activity.playlist_id);
              enriched.playlistInfo = {
                title: playlist.name || "Playlist desconocida",
              };
            } catch (error) {
              console.warn(`Error fetching playlist ${activity.playlist_id}:`, error);
            }
          }

          return enriched;
        } catch (error) {
          console.warn("Error enriching activity:", error);
          return activity;
        }
      })
    );

    return enrichedActivities;
  };

  const filterActivities = () => {
    if (activeFilter === "all") {
      setFilteredActivities(activities);
    } else {
      setFilteredActivities(activities.filter(activity => activity.event_type === activeFilter));
    }
  };

  const handleActivityPress = async (activity: FriendActivity) => {
    try {
      switch (activity.event_type) {
        case "save_song":
        case "like_song":
          if (activity.songInfo?.album_id) {
            // Ir directamente al álbum/colección
            router.push({
              pathname: "/collection/[collection_id]" as any,
              params: { collection_id: activity.songInfo.album_id },
            });
          } else if (activity.playlist_id && activity.event_type === "save_song") {
            // Si es save_song y tenemos playlist_id, ir a la playlist
            router.push({
              pathname: "/playlists/[playlist_id]" as any,
              params: { playlist_id: activity.playlist_id },
            });
          }
          break;
        case "follow_user":
          if (activity.target_id) {
            router.push(`/user/${activity.target_id}` as any);
          }
          break;
      }
    } catch (error) {
      console.warn("Error navigating to activity content:", error);
    }
  };

  const getActivityDescription = (activity: FriendActivity) => {
    const timeAgo = getTimeAgo(activity.timestamp);
    
    switch (activity.event_type) {
      case "save_song":
        if (activity.songInfo && activity.playlistInfo) {
          return `Guardó "${activity.songInfo.title}" en "${activity.playlistInfo.title}" · ${timeAgo}`;
        } else if (activity.songInfo) {
          return `Guardó "${activity.songInfo.title}" · ${timeAgo}`;
        }
        return `Guardó una canción · ${timeAgo}`;
      case "like_song":
        if (activity.songInfo) {
          const artistsText = activity.songInfo.artists_names.length > 0 
            ? ` de ${activity.songInfo.artists_names.join(", ")}`
            : "";
          return `Le gustó "${activity.songInfo.title}"${artistsText} · ${timeAgo}`;
        }
        return `Le gustó una canción · ${timeAgo}`;
      case "follow_user":
        if (activity.targetUserInfo) {
          return `Siguió a ${activity.targetUserInfo.username} · ${timeAgo}`;
        }
        return `Siguió a un artista · ${timeAgo}`;
      default:
        return `Actividad · ${timeAgo}`;
    }
  };

  const getTimeAgo = (timestamp: string): string => {
    const now = new Date();
    const activityTime = new Date(timestamp);
    const diffMs = now.getTime() - activityTime.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return "hace unos minutos";
    if (diffHours < 24) return `hace ${diffHours}h`;
    if (diffDays < 7) return `hace ${diffDays}d`;
    return activityTime.toLocaleDateString();
  };

  const getActivityIcon = (eventType: string) => {
    switch (eventType) {
      case "save_song":
        return "bookmark";
      case "like_song":
        return "heart";
      case "follow_user":
        return "user-plus";
      default:
        return "activity";
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={COLORS.secondary} />
        <AppText style={styles.loadingText}>Cargando actividad...</AppText>
      </View>
    );
  }

  if (activities.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Feather name="users" size={48} color={COLORS.textSecondary} />
        <AppText style={styles.emptyTitle}>Sin actividad</AppText>
        <AppText style={styles.emptySubtitle}>
          Sigue a más artistas para ver su actividad aquí
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Filtros */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filtersContainer}
        contentContainerStyle={styles.filtersContent}
      >
        {ACTIVITY_FILTERS.map((filter, index) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterChip,
              activeFilter === filter.key && styles.filterChipActive,
              index === 0 && { marginLeft: 16 }, // Solo el primer filtro tiene margen izquierdo
              index === ACTIVITY_FILTERS.length - 1 && { marginRight: 16 } // El último filtro tiene margen derecho
            ]}
            onPress={() => setActiveFilter(filter.key)}
          >
            <AppText
              style={[
                styles.filterText,
                activeFilter === filter.key && styles.filterTextActive,
              ]}
            >
              {filter.label}
            </AppText>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Lista de actividades */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.activitiesContainer}
        contentContainerStyle={styles.activitiesContent}
      >
        {filteredActivities.map((activity, index) => (
          <TouchableOpacity
            key={`${activity.user.id}-${activity.timestamp}-${index}`}
            style={[
              styles.activityCard,
              index === 0 && { marginLeft: 16 }, // Solo la primera card tiene margen izquierdo
              index === filteredActivities.length - 1 && { marginRight: 16 } // La última card tiene margen derecho
            ]}
            onPress={() => handleActivityPress(activity)}
          >
            <View style={styles.activityHeader}>
              <View style={styles.userInfo}>
                <View style={styles.avatarContainer}>
                  {activity.user.profilePhoto ? (
                    <Image
                      source={{ uri: activity.user.profilePhoto }}
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Feather name="user" size={16} color={COLORS.textSecondary} />
                    </View>
                  )}
                  <View style={styles.activityIndicator}>
                    <Feather
                      name={getActivityIcon(activity.event_type)}
                      size={10}
                      color="#fff"
                    />
                  </View>
                </View>
                <View style={styles.userDetails}>
                  <AppText style={styles.username} numberOfLines={1}>
                    {activity.user.username}
                  </AppText>
                  <AppText style={styles.activityDescription} numberOfLines={3}>
                    {getActivityDescription(activity)}
                  </AppText>
                </View>
              </View>
            </View>

            {/* Contenido específico según el tipo de actividad */}
            {activity.event_type === "follow_user" && activity.targetUserInfo && (
              <View style={styles.targetUserContainer}>
                {activity.targetUserInfo.profilePhoto ? (
                  <Image
                    source={{ uri: activity.targetUserInfo.profilePhoto }}
                    style={styles.targetUserAvatar}
                  />
                ) : (
                  <View style={styles.targetUserAvatarPlaceholder}>
                    <Feather name="user" size={12} color={COLORS.textSecondary} />
                  </View>
                )}
                <AppText style={styles.targetUserName} numberOfLines={1}>
                  {activity.targetUserInfo.username}
                </AppText>
              </View>
            )}

            {(activity.event_type === "like_song" || activity.event_type === "save_song") && activity.songInfo && (
              <View style={styles.songContainer}>
                <Feather name="music" size={16} color={COLORS.textSecondary} />
                <View style={styles.songDetails}>
                  <AppText style={styles.songTitle} numberOfLines={1}>
                    {activity.songInfo.title}
                  </AppText>
                  {activity.songInfo.artists_names.length > 0 && (
                    <AppText style={styles.songArtists} numberOfLines={1}>
                      {activity.songInfo.artists_names.join(", ")}
                    </AppText>
                  )}
                </View>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
  },
  loadingText: {
    marginLeft: 8,
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  filtersContainer: {
    marginBottom: 16,
  },
  filtersContent: {
    paddingHorizontal: 0,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: COLORS.secondary,
  },
  filterText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  activitiesContainer: {},
  activitiesContent: {
    paddingHorizontal: 0,
  },
  activityCard: {
    width: 220,
    height: 160, // Altura fija para todas las cards
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
  },
  activityHeader: {
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatarContainer: {
    position: "relative",
    marginRight: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  activityIndicator: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  userDetails: {
    flex: 1,
  },
  username: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: "600",
    marginBottom: 4,
  },
  activityDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  // Nuevos estilos para contenido específico
  targetUserContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    padding: 8,
    backgroundColor: COLORS.background,
    borderRadius: 8,
  },
  targetUserAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  targetUserAvatarPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  targetUserName: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: "500",
    flex: 1,
  },
  songContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 8,
    padding: 8,
    backgroundColor: COLORS.background,
    borderRadius: 8,
  },
  songDetails: {
    flex: 1,
    marginLeft: 8,
  },
  songTitle: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: "500",
    marginBottom: 2,
  },
  songArtists: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});

export default FriendsActivityFeed;