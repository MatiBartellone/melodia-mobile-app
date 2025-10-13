import React from "react";
import { View, StyleSheet } from "react-native";
import { Slot } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "@/constants/colors";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { useUser } from "@/context/user-context";
import { useRouter } from "expo-router";
import { useEffect } from "react";

export default function CreateLightLayout() {
  const { user } = useUser();
  const router = useRouter();

  // Redirect non-artist users away from the create section to prevent direct access
  useEffect(() => {
    if (user && user.role && user.role !== "artist") {
      router.replace("/(tabs)");
    }
  }, [user, router]);

  // If user role is unknown yet, render an empty container to avoid flicker.
  if (!user || !user.role) return <View style={styles.container} />;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.tertiary ?? "#0f0f0f", "#050505"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Header
        username={user.username}
        photo={user.profilePhoto}
        right={
          <AppText
            weight="bold"
            style={{ color: COLORS.textPrimary, fontSize: 24 }}
          >
            Crear
          </AppText>
        }
      />
      <View style={styles.content}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  content: {
    flex: 1,
    padding: 16,
  },
});