import React, { useState, useMemo } from "react";
import { View, StyleSheet, ImageBackground, FlatList, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import NextBtn from "@/components/buttons/NextBtn";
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
    <ImageBackground
      source={require("../../../assets/images/tramas/8660.jpg")}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <View style={styles.header}>
        <AppText style={styles.title}>
          Configurá tus{"\n"}notificaciones.
        </AppText>
      </View>

      <View style={styles.contentHeader}>
        <AppText style={styles.subtitle}>
          Elegí qué notificaciones querés recibir. Podés cambiar esto en cualquier momento desde la configuración.
        </AppText>
      </View>

      <FlatList
        data={data}
        keyExtractor={(it) => it.id}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom buttons */}
      <View style={styles.bottomContainer}>
        <NextBtn
          onPress={handleContinue}
          disabled={isSaving}
          style={styles.continueButton}
        >
            <AppText style={styles.continueText}>{isSaving ? "Guardando..." : "Continuar"}</AppText>
        </NextBtn>
        
        <NextBtn
          onPress={handleSkip}
          disabled={isSaving}
          style={styles.skipButton}
        >
          <AppText style={styles.skipText}>Omitir</AppText>
        </NextBtn>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    lineHeight: 40,
  },
  contentHeader: {
    paddingHorizontal: 24,
  },
  subtitle: {
    fontSize: 14,
    color: "#999",
    lineHeight: 18,
    marginBottom: 8,
  },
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
  bottomContainer: {
    position: "absolute",
    bottom: 40,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
  continueButton: {
    width: "100%",
    marginBottom: 12,
    backgroundColor: COLORS.melodiaPrimary,
  },
  continueText: {
    color: "#fff",
    fontSize: 16,
  },
  skipButton: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  skipText: {
    color: "#999",
    fontSize: 16,
  },
});
