import React from "react";
import { View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import Header from "@/components/tabs/Header";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <Header
        username="Luna"
        fullName="Luna Doe"
      />
      <View style={styles.content}>
        <AppText weight="bold" style={styles.title}>
          ¡Bienvenido a Melodía!
        </AppText>
      </View>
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
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 28,
    color: COLORS.textPrimary,
    marginBottom: 24,
    marginTop: 32,
  },
});
