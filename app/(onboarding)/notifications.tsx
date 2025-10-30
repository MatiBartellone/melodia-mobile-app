import React, { useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import CustomSwitch from "@/components/CustomSwitch";
import NextBtn from "@/components/buttons/NextBtn";
import { COLORS } from "@/constants/colors";
import usersService from "@/services/usersService";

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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <AppText style={styles.title}>
          Configurá tus{"\n"}notificaciones.
        </AppText>
      </View>

      {/* Content */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <AppText style={styles.subtitle}>
            Elegí qué notificaciones querés recibir. Podés cambiar esto en cualquier momento desde la configuración.
          </AppText>

          <View style={styles.preferencesContainer}>
            {notificationPreferences.map((pref, index) => (
              <View 
                key={pref.id} 
                style={[
                  styles.preferenceItem,
                  index === notificationPreferences.length - 1 && styles.preferenceItemLast
                ]}
              >
                <View style={styles.preferenceTextContainer}>
                  <AppText style={styles.preferenceTitle}>{pref.title}</AppText>
                  <AppText style={styles.preferenceDescription}>
                    {pref.description}
                  </AppText>
                </View>
                <CustomSwitch
                  value={preferences[pref.id as keyof typeof preferences]}
                  onValueChange={() => togglePreference(pref.id)}
                />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    lineHeight: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 200,
  },
  content: {
    paddingHorizontal: 24,
  },
  subtitle: {
    fontSize: 16,
    color: "#999",
    marginBottom: 32,
    lineHeight: 22,
  },
  preferencesContainer: {
    marginTop: 8,
  },
  preferenceItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  preferenceItemLast: {
    borderBottomWidth: 0,
  },
  preferenceTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  preferenceTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#fff",
    marginBottom: 4,
  },
  preferenceDescription: {
    fontSize: 14,
    color: "#999",
    lineHeight: 18,
  },
  bottomContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
    backgroundColor: COLORS.background,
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
