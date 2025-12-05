import React from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useUser } from "@/context/user-context";
import { useAuth } from "@/context/auth-context";
import NextBtn from "@/components/buttons/NextBtn";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { LinearGradient } from "expo-linear-gradient";
import { CircleUserRound, Contact, Bell, Music } from "lucide-react-native";

interface SettingOption {
  icon: React.ComponentType<{ size: number; color: string }>;
  title: string;
  description: string;
  onPress: () => void;
}

export default function SettingsScreen() {
  const { user } = useUser();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)");
  };

  const settingsOptions: SettingOption[] = [
    {
      icon: CircleUserRound,
      title: user.role === "artist" ? "Perfil de artista" : "Perfil público",
      description:
        user.role === "artist"
          ? "Foto · Nombre artístico · Biografía · Galería de fotos"
          : "Foto · Nombre de usuario · Biografía",
      onPress: () => {
        router.push("/(tabs-alt)/settings/profile?from=settings");
      },
    },
    {
      icon: Contact,
      title: "Cuenta",
      description: "Información básica · Contacto",
      onPress: () => {
        router.push("/(tabs-alt)/settings/account");
      },
    },
    {
      icon: Bell,
      title: "Notificaciones",
      description: "Preferencias de notificaciones",
      onPress: () => {
        router.push("/(tabs-alt)/settings/notifications");
      },
    },
    {
      icon: Music,
      title: "Géneros Favoritos",
      description: "Elegí tus géneros musicales preferidos",
      onPress: () => {
        router.push("/(tabs-alt)/settings/genres");
      },
    }
    // {
    //   icon: Lock,
    //   title: "Privacidad",
    //   description: "Actualizar contraseña · Autenticación",
    //   onPress: () => {
    //     router.push("/(tabs-alt)/settings/privacy");
    //   },
    // },
  ];

  return (
    <View style={styles.container}>
      <HeaderAlt title="Configuración" backTo="/(tabs)" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {settingsOptions.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={styles.optionContainer}
            onPress={option.onPress}
          >
            <LinearGradient
              colors={[COLORS.background, "#252525"]}
              start={{ x: 0, y: 0 }}
              end={{
                x: 1.8
                , y: 1
              }}
              style={styles.optionContent}
            >
              <View style={styles.iconContainer}>
                <option.icon size={22} color="#fff" />
              </View>

              <View style={styles.textContainer}>
                <AppText style={styles.optionTitle}>{option.title}</AppText>
                <AppText style={styles.optionDescription}>
                  {option.description}
                </AppText>
              </View>

              <Feather name="chevron-right" size={20} color="#666" />
            </LinearGradient>
          </TouchableOpacity>
        ))}

        <View style={styles.logoutContainer}>
          <NextBtn
            onPress={handleLogout}
            style={styles.logoutButton}
            textStyle={{ fontSize: 14 }}
          >
            Cerrar sesión
          </NextBtn>
        </View>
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
  optionContainer: {
    marginTop: 20,
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  iconContainer: {
    marginRight: 16,
  },
  iconGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: "#999",
    lineHeight: 18,
  },
  logoutContainer: {
    marginTop: 40,
    marginBottom: 20,
    alignItems: "center",
  },
  logoutButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: "center",
  },
});
