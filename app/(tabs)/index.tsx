import React from "react";
import { View, Text, StyleSheet, Button, Alert } from "react-native";
import { useAuth } from "../../context/auth-context";
import { useRouter } from "expo-router";

export default function HomeScreen() {
  const { logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>¡Bienvenido a Melodía!</Text>
      <Button title="Cerrar sesión" onPress={handleLogout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0B0B0B",
  },
  title: { fontSize: 24, color: "#33A7FF", marginBottom: 24 },
});
