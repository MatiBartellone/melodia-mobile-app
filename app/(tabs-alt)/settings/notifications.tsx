import React, { useState, useEffect, useRef } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import CustomSwitch from "@/components/CustomSwitch";
import usersService from "@/services/usersService";
import { COLORS } from "@/constants/colors";

interface NotificationCategory {
  id: string;
  title: string;
  description: string;
  hasDetail?: boolean;
}

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState({
    "newReleases": true,
    "followActivity": true,
    "sharedContent": true,
    "newFollowers": true,
    "playlistLikes": true,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialMount = useRef(true);
  const hasPendingChanges = useRef(false);

  const loadInitialPreferences = async () => {
    setIsLoading(true);
    const preferences = await usersService.getNotificationPreferences();
    
    if (preferences) {
      setNotifications({
        "newReleases": preferences["newReleases"] ?? true,
        "followActivity": preferences["followActivity"] ?? true,
        "sharedContent": preferences["sharedContent"] ?? true,
        "newFollowers": preferences["newFollowers"] ?? true,
        "playlistLikes": preferences["playlistLikes"] ?? true,
      });
    }
    
    setIsLoading(false);
  };

  const savePreferencesImmediately = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    usersService.updateNotificationPreferences(notifications);
  };

  const savePreferencesWithDebounce = async () => {
    setIsSaving(true);
    const success = await usersService.updateNotificationPreferences(notifications);
    
    if (success) {
      hasPendingChanges.current = false;
    }
    
    setIsSaving(false);
  };

  useEffect(() => {
    loadInitialPreferences();
  }, []);

  useEffect(() => {
    return () => {
      if (hasPendingChanges.current) {
        savePreferencesImmediately();
      }
    };
  }, [notifications]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    hasPendingChanges.current = true;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(savePreferencesWithDebounce, 2000);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [notifications]);

  const toggleNotification = (id: string) => {
    setNotifications((prev) => ({
      ...prev,
      [id]: !prev[id as keyof typeof prev],
    }));
  };

  const notificationCategories: NotificationCategory[] = [
    {
      id: "newReleases",
      title: "Nuevos lanzamientos",
      description: "Canciones y álbums de tus artistas",
      hasDetail: true,
    },
    {
      id: "followActivity",
      title: "Actividad de usuarios seguidos",
      description: "Playlists públicas de quienes seguís",
    },
    {
      id: "sharedContent",
      title: "Contenido compartido",
      description: "Canciones y playlists compartidas",
    },
    {
      id: "newFollowers",
      title: "Nuevos seguidores",
      description: "Cuando te empiecen a seguir",
    },
    {
      id: "playlistLikes",
      title: "Me gusta en mis playlists",
      description: "Cuando le den me gusta a tus playlists",
    },
  ];

  return (
    <View style={styles.container}>
      <HeaderAlt title="Notificaciones" backTo="/(tabs-alt)/settings" />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.melodiaPrimary} />
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.headerTextContainer}>
            <AppText style={styles.headerText}>
              Elige qué notificaciones te gustaría recibir.
            </AppText>
          </View>

          {notificationCategories.map((category, index) => (
            <View key={category.id} style={styles.categoryContainer}>
              {category.hasDetail ? (
                <TouchableOpacity
                  style={styles.categoryContent}
                  onPress={() => {
                    router.push(`/(tabs-alt)/settings/notification-detail?category=${category.id}`);
                  }}
                >
                  <View style={styles.textContainer}>
                    <AppText style={styles.categoryTitle}>{category.title}</AppText>
                    <AppText style={styles.categoryDescription}>
                      {category.description}
                    </AppText>
                  </View>
                  <Feather name="chevron-right" size={20} color="#666" />
                </TouchableOpacity>
              ) : (
                <View style={styles.categoryContent}>
                  <View style={styles.textContainer}>
                    <AppText style={styles.categoryTitle}>{category.title}</AppText>
                    <AppText style={styles.categoryDescription}>
                      {category.description}
                    </AppText>
                  </View>
                  <CustomSwitch
                    value={notifications[category.id as keyof typeof notifications]}
                    onValueChange={() => toggleNotification(category.id)}
                  />
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTextContainer: {
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerText: {
    fontSize: 12,
    color: "#999",
    lineHeight: 20,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  categoryContainer: {
  },
  categoryContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  textContainer: {
    flex: 1,
    marginRight: 12,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: "400",
    color: "#fff",
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 14,
    color: "#999",
  },
});
