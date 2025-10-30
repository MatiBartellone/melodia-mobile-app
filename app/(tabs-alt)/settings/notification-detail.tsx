import React, { useState, useEffect, useRef } from "react";
import { View, StyleSheet, ScrollView, ActivityIndicator, Image, TouchableOpacity, Animated } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import CustomSwitch from "@/components/CustomSwitch";
import usersService from "@/services/usersService";
import { useUser } from "@/context/user-context";
import { useNotificationPreferences } from "@/context/notification-preferences-context";
import { COLORS } from "@/constants/colors";

interface Artist {
  id: string;
  username: string;
  profilePhoto?: string;
  followersCount: number;
}

export default function NotificationDetailScreen() {
  const params = useLocalSearchParams<{ category: string }>();
  const category = params.category || "newReleases";
  const router = useRouter();
  const { user } = useUser();
  const { preferences, isSaving, updatePreference } = useNotificationPreferences();
  
  const [artists, setArtists] = useState<Artist[]>([]);
  const [mutedArtistIds, setMutedArtistIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const shakeAnimations = useRef<Map<string, Animated.Value>>(new Map());

  const globalEnabled = preferences[category] ?? true;

  const getShakeAnimation = (artistId: string) => {
    if (!shakeAnimations.current.has(artistId)) {
      shakeAnimations.current.set(artistId, new Animated.Value(0));
    }
    return shakeAnimations.current.get(artistId)!;
  };

  const triggerShake = (artistId: string) => {
    const shakeAnim = getShakeAnimation(artistId);
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const loadMutedArtists = async () => {
    try {
      const mutedIds = await usersService.getMutedArtists();
      setMutedArtistIds(new Set(mutedIds));
    } catch (error) {
      console.error("Error loading muted artists:", error);
    }
  };

  const loadFollowedArtists = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    try {
      const [followData] = await Promise.all([
        usersService.getFollowing(user.id, "artist"),
        loadMutedArtists(),
      ]);
      
      const artistsList = followData.follows || [];
      setArtists(artistsList);
    } catch (error) {
      console.error("Error loading followed artists:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFollowedArtists();
  }, [user?.id]);

  const toggleArtistNotification = async (artistId: string) => {
    triggerShake(artistId);
    
    const isCurrentlyMuted = mutedArtistIds.has(artistId);
    
    const newMutedSet = new Set(mutedArtistIds);
    if (isCurrentlyMuted) {
      newMutedSet.delete(artistId);
    } else {
      newMutedSet.add(artistId);
    }
    setMutedArtistIds(newMutedSet);
    
    try {
      const success = isCurrentlyMuted 
        ? await usersService.unmuteArtist(artistId)
        : await usersService.muteArtist(artistId);
      
      if (!success) {
        setMutedArtistIds(mutedArtistIds);
        console.error("Failed to toggle artist mute status");
      }
    } catch (error) {
      setMutedArtistIds(mutedArtistIds);
      console.error("Error toggling artist notification:", error);
    }
  };

  if (category !== "newReleases") {
    return null;
  }

  return (
    <View style={styles.container}>
      <HeaderAlt title="Nuevos lanzamientos" backTo="/(tabs-alt)/settings/notifications" />

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.descriptionContainer}>
          <AppText style={styles.descriptionText}>
            Notificaciones push para los nuevos lanzamientos de los artistas que sigues
          </AppText>
        </View>

        <View style={styles.globalToggleContainer}>
          <View style={styles.globalToggleContent}>
            <AppText style={styles.globalToggleTitle}>Nuevos lanzamientos</AppText>
            <AppText style={styles.globalToggleSubtitle}>
              Desactiva para no recibir ninguna notificación
            </AppText>
          </View>
          <CustomSwitch
            value={globalEnabled}
            onValueChange={(value) => updatePreference(category, value)}
          />
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.melodiaPrimary} />
          </View>
        ) : globalEnabled ? (
          <View style={styles.artistsSection}>
            <AppText style={styles.sectionTitle}>Artistas que sigues</AppText>
            <AppText style={styles.sectionSubtitle}>
              Tocá la campana para activar o silenciar notificaciones de cada artista
            </AppText>
            
            {artists.map((artist) => (
              <View key={artist.id} style={styles.artistItem}>
                <TouchableOpacity 
                  style={styles.artistTouchable}
                  onPress={() => router.push(`/(tabs-alt)/user/${artist.id}`)}
                  activeOpacity={0.7}
                >
                  <Image
                    source={{ uri: artist.profilePhoto || 'https://via.placeholder.com/50' }}
                    style={styles.artistImage}
                  />
                  <View style={styles.artistInfo}>
                    <AppText style={styles.artistName}>{artist.username}</AppText>
                    <AppText style={styles.artistFollowers}>
                      {artist.followersCount} {artist.followersCount === 1 ? 'seguidor' : 'seguidores'}
                    </AppText>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => toggleArtistNotification(artist.id)}
                  style={styles.bellButton}
                  activeOpacity={0.6}
                >
                  <Animated.View
                    style={{
                      transform: [{ rotate: getShakeAnimation(artist.id).interpolate({
                        inputRange: [-10, 10],
                        outputRange: ['-10deg', '10deg'],
                      }) }],
                    }}
                  >
                    <Ionicons
                      name={mutedArtistIds.has(artist.id) ? "notifications-outline" : "notifications"}
                      size={24}
                      color={mutedArtistIds.has(artist.id) ? "#666" : COLORS.melodiaPrimary}
                    />
                  </Animated.View>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  descriptionContainer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
  descriptionText: {
    fontSize: 12,
    color: "#999",
    lineHeight: 20,
  },
  savingText: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.melodiaPrimary,
  },
  globalToggleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a2a",
  },
  globalToggleContent: {
    flex: 1,
    marginRight: 12,
  },
  globalToggleTitle: {
    fontSize: 16,
    fontWeight: "400",
    color: "#fff",
    marginBottom: 4,
  },
  globalToggleSubtitle: {
    fontSize: 14,
    color: "#999",
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  artistsSection: {
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#999",
    marginBottom: 16,
  },
  artistItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  artistTouchable: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  artistImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#2a2a2a",
  },
  artistInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 12,
  },
  artistName: {
    fontSize: 16,
    fontWeight: "400",
    color: "#fff",
    marginBottom: 2,
  },
  artistFollowers: {
    fontSize: 14,
    color: "#999",
  },
  bellButton: {
    padding: 8,
  },
});
