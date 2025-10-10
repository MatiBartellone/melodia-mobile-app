import React from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, FontAwesome5 } from "@expo/vector-icons";
import { router } from "expo-router";
import { useUser } from "@/context/user-context";
import { useAuth } from "@/context/auth-context";
import NextBtn from "@/components/buttons/NextBtn";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { LinearGradient } from "expo-linear-gradient";

interface SettingOption {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
  iconLibrary?: "Feather" | "FontAwesome5";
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
      icon: "user-circle",
      iconLibrary: "FontAwesome5",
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
      icon: "user-cog",
      iconLibrary: "FontAwesome5",
      title: "Cuenta",
      description: "Información básica · Contacto",
      onPress: () => {
        router.push("/(tabs-alt)/settings/account");
      },
    },
    {
      icon: "lock",
      title: "Privacidad",
      description: "Actualizar contraseña · Autenticación",
      onPress: () => {
        router.push("/(tabs-alt)/settings/privacy");
      },
    },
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
              colors={["#0B0B0B", "#1A1A1A", "#252525"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.optionContent}
            >
              <View style={styles.iconContainer}>
                {option.iconLibrary === "FontAwesome5" ? (
                  <FontAwesome5
                    name={option.icon as any}
                    size={22}
                    color="#fff"
                  />
                ) : (
                  <Feather name={option.icon as any} size={24} color="#fff" />
                )}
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
    backgroundColor: "#0B0B0B",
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
