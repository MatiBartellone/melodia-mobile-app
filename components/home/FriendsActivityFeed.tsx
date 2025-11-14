import React, { useState, useEffect, useRef } from "react";
import { 
  View, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet, 
  Image,
  ActivityIndicator,
  Animated,
  Easing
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
  { key: "save_song" as ActivityFilter, label: "Guardados" },
  { key: "follow_user" as ActivityFilter, label: "Seguidos" },
  { key: "like_song" as ActivityFilter, label: "Me gusta" },
];

// Configuración del resumen
const MAX_FRIENDS_TO_PROCESS = 10; // Máximo de amigos para procesar (performance)
const ACTIVITIES_PER_PAGE = 10;  // Actividades por página
const MAX_TOTAL_ACTIVITIES = 50;  // Máximo total de actividades

interface Props {
  userId: string;
}

const FriendsActivityFeed: React.FC<Props> = ({ userId }) => {
  const [allActivities, setAllActivities] = useState<FriendActivity[]>([]);
  const [displayedActivities, setDisplayedActivities] = useState<FriendActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ActivityFilter>("all");
  const [filteredActivities, setFilteredActivities] = useState<FriendActivity[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [showEndMessage, setShowEndMessage] = useState(false);
  
  // Animación para el efecto shimmer
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (userId) {
      fetchFriendsActivity();
    }
  }, [userId]);

  useEffect(() => {
    filterActivities();
  }, [displayedActivities, activeFilter]);

  // Animación shimmer
  useEffect(() => {
    if (loading) {
      const shimmerAnimation = Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        })
      );
      shimmerAnimation.start();
      return () => shimmerAnimation.stop();
    }
  }, [loading, shimmerAnim]);

  const fetchFriendsActivity = async () => {
    setLoading(true);
    try {
      // Obtener amigos (limitado para performance)
      const friends = await usersService.getFriends(userId);
      if (!friends || friends.length === 0) {
        setAllActivities([]);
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

      const recentActivities = friendsActivities.slice(0, MAX_TOTAL_ACTIVITIES);
      console.log(`Cargando ${recentActivities.length} actividades totales`);

      // Enriquecer con información específica
      const enrichedActivities = await enrichActivitiesWithDetails(recentActivities);
      
      // Establecer actividades y mostrar las primeras
      setAllActivities(enrichedActivities);
      setDisplayedActivities(enrichedActivities.slice(0, ACTIVITIES_PER_PAGE));
      setCurrentPage(0);
      setHasMore(enrichedActivities.length > ACTIVITIES_PER_PAGE);
      setShowEndMessage(false);
    } catch (error) {
      console.error("Error fetching friends activity:", error);
      setAllActivities([]);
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
                collection_id: song.collection_id, // Usar collection_id del response
                collection_name: song.collection_name, // Incluir nombre de la colección
                cover: song.cover_url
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
      setFilteredActivities(displayedActivities);
    } else {
      setFilteredActivities(displayedActivities.filter(activity => activity.event_type === activeFilter));
    }
  };

  const loadMoreActivities = () => {
    if (!hasMore || loadingMore) return;
    
    setLoadingMore(true);
    
    setTimeout(() => {
      const nextPage = currentPage + 1;
      const startIndex = nextPage * ACTIVITIES_PER_PAGE;
      const endIndex = startIndex + ACTIVITIES_PER_PAGE;
      
      const newActivities = allActivities.slice(0, endIndex);
      setDisplayedActivities(newActivities);
      setCurrentPage(nextPage);
      
      const hasMoreData = endIndex < allActivities.length;
      setHasMore(hasMoreData);
      
      // Mostrar mensaje de fin si no hay más datos
      if (!hasMoreData) {
        setShowEndMessage(true);
        // NO ocultar automáticamente - se mantiene visible
      } else {
        setShowEndMessage(false); // Ocultar si hay más datos
      }
      
      setLoadingMore(false);
    }, 800); // Simular delay de carga
  };

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isCloseToEnd = layoutMeasurement.width + contentOffset.x >= contentSize.width - 50;
    
    if (isCloseToEnd && hasMore && !loadingMore) {
      loadMoreActivities();
    } else if (isCloseToEnd && !hasMore) {
      // Mostrar mensaje de fin cuando está al final y no hay más datos
      setShowEndMessage(true);
    }
  };

  const handleActivityPress = async (activity: FriendActivity) => {
    try {
      switch (activity.event_type) {
        case "save_song":
          // Para save_song, determinar si es canción en playlist o colección completa
          if (activity.songInfo && activity.playlistInfo) {
            // Es una canción guardada en playlist - intentar ir a playlist primero
            try {
              router.push({
                pathname: "/(tabs-alt)/playlist/[playlistId]" as any,
                params: { playlistId: activity.playlist_id },
              });
            } catch (error) {
              console.warn("Error navegando a playlist (posiblemente privada), redirigiendo a colección:", error);
              // Si falla (playlist privada), ir a la colección de la canción
              if (activity.songInfo?.collection_id) {
                router.push({
                  pathname: "/collection/[collection_id]" as any,
                  params: { collection_id: activity.songInfo.collection_id },
                });
              }
            }
          } else if (activity.songInfo) {
            // Es una colección completa guardada - ir directamente a la colección
            router.push({
              pathname: "/collection/[collection_id]" as any,
              params: { collection_id: activity.songInfo.collection_id },
            });
          }
          break;
        case "like_song":
          // Para like_song, ir siempre a la colección
          if (activity.songInfo?.collection_id) {
            router.push({
              pathname: "/collection/[collection_id]" as any,
              params: { collection_id: activity.songInfo.collection_id },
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
          return `Empezó a seguir a ${activity.targetUserInfo.username} · ${timeAgo}`;
        }
        return `Empezó a seguir a un artista · ${timeAgo}`;
      default:
        return `Actividad · ${timeAgo}`;
    }
  };

  const getTimeAgo = (timestamp: string): string => {
    const now = new Date();
    const activityTime = new Date(timestamp);
    const diffMs = now.getTime() - activityTime.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 5) return "hace unos minutos";
    if (diffMinutes < 60) return `hace ${diffMinutes} minutos`;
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

  // Componente shimmer animado
  const ShimmerView: React.FC<{ style: any; children?: React.ReactNode }> = ({ style, children }) => {
    const animatedOpacity = shimmerAnim.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0.3, 0.7, 0.3],
    });

    return (
      <Animated.View style={[style, { opacity: animatedOpacity }]}>
        {children}
      </Animated.View>
    );
  };

  // Skeleton solo para cards con efecto shimmer
  const renderSkeleton = () => (
    <View style={styles.container}>
      {/* Título real */}
      <View style={styles.titleContainer}>
        <AppText weight="bold" style={styles.sectionTitle}>Actividad de amigos</AppText>
      </View>
      
      {/* Filtros reales */}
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
              index === 0 && { marginLeft: 16 },
              index === ACTIVITY_FILTERS.length - 1 && { marginRight: 16 }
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
      
      {/* Solo Cards skeleton con efecto shimmer */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.activitiesContainer}
        contentContainerStyle={styles.activitiesContent}
      >
        {[1, 2, 3].map((_, index) => (
          <View
            key={index}
            style={[
              styles.skeletonCard,
              index === 0 && { marginLeft: 16 },
              index === 2 && { marginRight: 16 }
            ]}
          >
            <View style={styles.skeletonCardContent}>
              <ShimmerView style={styles.skeletonAvatar} />
              <View style={styles.skeletonTextContainer}>
                <ShimmerView style={[styles.skeletonText, { width: '70%' }]} />
                <ShimmerView style={[styles.skeletonText, { width: '90%', marginTop: 4 }]} />
                <ShimmerView style={[styles.skeletonText, { width: '60%', marginTop: 2 }]} />
              </View>
            </View>
            <ShimmerView style={styles.skeletonBottom} />
          </View>
        ))}
      </ScrollView>
    </View>
  );

  if (loading) {
    return renderSkeleton();
  }

  if (allActivities.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Feather name="users" size={48} color={COLORS.textSecondary} />
        <AppText style={styles.emptyTitle}>Sin actividad</AppText>
        <AppText style={styles.emptySubtitle}>
          Invita a amigos a Melodía para ver su actividad aquí
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Título de la sección */}
      <View style={styles.titleContainer}>
        <AppText weight="bold" style={styles.sectionTitle}>Actividad de amigos</AppText>
      </View>
      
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
            onPress={() => {
              setActiveFilter(filter.key);
              // Resetear paginación cuando cambia el filtro
              setCurrentPage(0);
              setDisplayedActivities(allActivities.slice(0, ACTIVITIES_PER_PAGE));
              setHasMore(allActivities.length > ACTIVITIES_PER_PAGE);
              setShowEndMessage(false);
            }}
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
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {filteredActivities.map((activity, index) => (
          <TouchableOpacity
            key={`${activity.user.id}-${activity.timestamp}-${index}`}
            style={[
              styles.activityCard,
              index === 0 && { marginLeft: 16 }, // Solo la primera card tiene margen izquierdo
              index === filteredActivities.length - 1 && { marginRight: loadingMore ? 4 : 16 } // Ajustar margen si hay loading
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
            
            {/* Spacer para empujar contenido al bottom */}
            <View style={{ flex: 1 }} />

            {/* Contenido específico según el tipo de actividad - siempre al bottom */}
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
                {activity.songInfo.cover ? (
                  <Image
                    source={{ uri: activity.songInfo.cover }}
                    style={styles.targetUserAvatar}
                  />
                ) : (
                  <View style={styles.targetUserAvatarPlaceholder}>
                    <Feather name="music" size={16} color={COLORS.textSecondary} />
                  </View>
                )}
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
        
        {/* Loading indicator al final o mensaje de fin */}
        {loadingMore && (
          <View style={styles.loadingMoreContainer}>
            <ActivityIndicator size="small" color={COLORS.secondary} />
          </View>
        )}
        
        {showEndMessage && (
          <View style={styles.endMessageContainer}>
            <AppText style={styles.endMessageText}>¡Has visto toda la actividad!</AppText>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  titleContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    color: COLORS.textPrimary,
  },
  // Skeleton styles - solo cards con efecto shimmer
  skeletonCard: {
    width: 220,
    height: 160,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    overflow: 'hidden',
  },
  skeletonCardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  skeletonAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    marginRight: 12,
  },
  skeletonTextContainer: {
    flex: 1,
  },
  skeletonText: {
    height: 12,
    backgroundColor: COLORS.background,
    borderRadius: 6,
  },
  skeletonBottom: {
    marginTop: 'auto',
    height: 36,
    backgroundColor: COLORS.background,
    borderRadius: 8,
  },
  loadingMoreContainer: {
    width: 60,
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  endMessageContainer: {
    width: 140,
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderStyle: 'dashed',
  },
  endMessageText: {
    fontSize: 12,
    color: COLORS.secondary,
    textAlign: 'center',
    paddingHorizontal: 8,
    lineHeight: 16,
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