import React, { useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import CustomSwitch from "@/components/CustomSwitch";
import { COLORS } from "@/constants/colors";

interface NotificationCategory {
  id: string;
  title: string;
  description: string;
  hasDetail?: boolean;
}

export default function NotificationsScreen() {
  // Estado local para los toggles (TODO: persistir en backend/contexto)
  const [notifications, setNotifications] = useState({
    "nuevos-lanzamientos": true,
    "actividad-usuarios": true,
    "contenido-compartido": true,
    "nuevos-seguidores": true,
    "likes-playlists": true,
  });

  const toggleNotification = (id: string) => {
    setNotifications((prev) => ({
      ...prev,
      [id]: !prev[id as keyof typeof prev],
    }));
    // TODO: Guardar preferencia en backend
  };

  const notificationCategories: NotificationCategory[] = [
    {
      id: "nuevos-lanzamientos",
      title: "Nuevos lanzamientos",
      description: "Canciones y álbums de tus artistas",
      hasDetail: true,
    },
    {
      id: "actividad-usuarios",
      title: "Actividad de usuarios",
      description: "Playlists de quienes seguís",
    },
    {
      id: "contenido-compartido",
      title: "Contenido compartido",
      description: "Canciones y playlists compartidas",
    },
    {
      id: "nuevos-seguidores",
      title: "Nuevos seguidores",
      description: "Cuando te empiecen a seguir",
    },
    {
      id: "likes-playlists",
      title: "Me gusta en mis playlists",
      description: "Cuando le den me gusta a tus playlists",
    },
  ];

  return (
    <View style={styles.container}>
      <HeaderAlt title="Notificaciones" backTo="/(tabs-alt)/settings" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerTextContainer}>
            <AppText style={styles.headerText}>
            Elige qué notificaciones push y por email te gustaría recibir.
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
