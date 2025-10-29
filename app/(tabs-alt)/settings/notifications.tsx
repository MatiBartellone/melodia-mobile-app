import React from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import CustomSwitch from "@/components/CustomSwitch";
import { useNotificationPreferences } from "@/context/notification-preferences-context";
import { COLORS } from "@/constants/colors";

interface NotificationCategory {
  id: string;
  title: string;
  description: string;
  hasDetail?: boolean;
}

export default function NotificationsScreen() {
  const { preferences, isLoading, isSaving, updatePreference } = useNotificationPreferences();

  const toggleNotification = (id: string) => {
    const currentValue = preferences[id] ?? true;
    updatePreference(id, !currentValue);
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
            {isSaving ? (
              <AppText style={styles.savingText}>Guardando cambios…</AppText>
            ) : null}
          </View>

          {notificationCategories.map((category, index) => (
            <View key={category.id} style={styles.categoryContainer}>
              {category.hasDetail ? (
                <TouchableOpacity
                  style={styles.categoryContent}
                  onPress={() => {
                    router.push({
                      pathname: "/(tabs-alt)/settings/notification-detail",
                      params: { 
                        category: category.id,
                        enabled: preferences[category.id] ? "true" : "false"
                      }
                    });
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
                    value={preferences[category.id] ?? true}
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
  savingText: {
    marginTop: 4,
    fontSize: 12,
    color: COLORS.melodiaPrimary,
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
