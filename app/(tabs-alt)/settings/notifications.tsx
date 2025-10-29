import React from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";

interface NotificationCategory {
  title: string;
  description: string;
  onPress?: () => void;
}

export default function NotificationsScreen() {
  const notificationCategories: NotificationCategory[] = [
    {
      title: "Nuevos lanzamientos",
      description: "Push, Email",
      onPress: () => {
        console.log("Nuevos lanzamientos");
      },
    },
    {
      title: "Actividad de usuarios",
      description: "Push, Email",
      onPress: () => {
        console.log("Actividad de usuarios");
      },
    },
    {
      title: "Contenido compartido",
      description: "Push, Email",
      onPress: () => {
        console.log("Contenido compartido");
      },
    },
    {
      title: "Nuevos seguidores",
      description: "Push",
      onPress: () => {
        console.log("Nuevos seguidores");
      },
    },
    {
      title: "Me gusta en mis playlists",
      description: "Push",
      onPress: () => {
        console.log("Me gusta en mis playlists");
      },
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
          <TouchableOpacity
            key={index}
            style={styles.categoryContainer}
            onPress={category.onPress}
          >
            <View style={styles.categoryContent}>
              <View style={styles.textContainer}>
                <AppText style={styles.categoryTitle}>{category.title}</AppText>
                <AppText style={styles.categoryDescription}>
                  {category.description}
                </AppText>
              </View>

              <Feather name="chevron-right" size={20} color="#666" />
            </View>
          </TouchableOpacity>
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
