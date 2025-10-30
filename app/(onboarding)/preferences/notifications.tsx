import React, { useState, useMemo } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import PreferencesScreenLayout from "@/components/PreferencesScreenLayout";
import { COLORS } from "@/constants/colors";
import usersService from "@/services/usersService";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

interface NotificationPreference {
  id: string;
  title: string;
  description: string;
}

export default function OnboardingNotificationsScreen() {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const [preferences, setPreferences] = useState({
    newReleases: true,
    followActivity: false,
    sharedContent: true,
    newFollowers: true,
    playlistLikes: false,
  });

  const notificationPreferences: NotificationPreference[] = [
    {
      id: "newReleases",
      title: "Nuevos lanzamientos",
      description: "Canciones y álbums de tus artistas",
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
      id: "followActivity",
      title: "Actividad de usuarios seguidos",
      description: "Playlists públicas de quienes seguís",
    },
    {
      id: "playlistLikes",
      title: "Me gusta en mis playlists",
      description: "Cuando le den me gusta a tus playlists",
    },
  ];

  const togglePreference = (id: string) => {
    setPreferences((prev) => ({
      ...prev,
      [id]: !prev[id as keyof typeof prev],
    }));
  };

  const handleContinue = async () => {
    setIsSaving(true);
    try {
      await usersService.updateNotificationPreferences(preferences);
      router.replace("/(tabs)");
    } catch (error) {
      console.error("Error saving notification preferences:", error);
      router.replace("/(tabs)");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = () => {
    router.replace("/(tabs)");
  };

  const getIcon = (id: string): { lib: "Ionicons" | "MaterialCommunityIcons"; name: any } => {
    switch (id) {
      case "newReleases":
        return { lib: "Ionicons", name: "musical-notes" };
      case "sharedContent":
        return { lib: "Ionicons", name: "share-social" };
      case "newFollowers":
        return { lib: "Ionicons", name: "person-add" };
      case "followActivity":
        return { lib: "Ionicons", name: "people" };
      case "playlistLikes":
        return { lib: "Ionicons", name: "heart" };
      default:
        return { lib: "Ionicons", name: "notifications" };
    }
  };

  const data = useMemo(() => notificationPreferences, []);

  const renderItem = ({ item }: { item: NotificationPreference }) => {
    const isActive = preferences[item.id as keyof typeof preferences];
    const icon = getIcon(item.id);
    const IconComp = icon.lib === "Ionicons" ? Ionicons : MaterialCommunityIcons;
    return (
      <View style={styles.rectCol}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => togglePreference(item.id)}
          style={[
            styles.rectBtn,
            isActive
              ? { backgroundColor: "rgba(255,255,255,0.10)", borderColor: COLORS.melodiaPrimary }
              : { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.18)" },
          ]}
        >
          <View style={styles.rectInner}>
            <View style={styles.iconBox}>
              <IconComp
                name={icon.name}
                size={24}
                color={"#fff"}
              />
            </View>
            <View style={styles.textBox}>
              <AppText weight="medium" style={styles.rectTitle}>
                {item.title}
              </AppText>
              <AppText style={styles.rectDescription}>
                {item.description}
              </AppText>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <PreferencesScreenLayout
      title="Configurá tus notificaciones."
      subtitle="Elegí qué notificaciones querés recibir. Podés cambiar esto en cualquier momento desde la configuración."
      onContinue={handleContinue}
      onSkip={handleSkip}
      continueText={isSaving ? "Guardando..." : "Continuar"}
      disabled={isSaving}
    >
      <FlatList
        data={data}
        keyExtractor={(it) => it.id}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </PreferencesScreenLayout>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    paddingBottom: 200,
  },
  rectCol: {
    width: "100%",
    alignItems: "stretch",
    marginBottom: 8,
  },
  rectBtn: {
    width: "100%",
    borderRadius: 18,
    alignItems: "stretch",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.18)",
  },
  rectInner: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  textBox: {
    flex: 1,
  },
  rectTitle: {
    color: "#fff",
    fontSize: 16,
    textAlign: "left",
    marginBottom: 6,
  },
  rectDescription: {
    color: "#bbb",
    fontSize: 13,
    textAlign: "left",
    lineHeight: 18,
  },
});
