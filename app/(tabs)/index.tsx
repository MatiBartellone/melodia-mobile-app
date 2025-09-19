import React from "react";
import { View, StyleSheet } from "react-native";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";

export default function HomeScreen() {
  const { user } = useUser();

  return (
    <View style={styles.container}>
      <Header
        username={user.username}
        photo={user.photo}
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
