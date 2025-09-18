import React from "react";
import { useRouter } from "expo-router";
import { View, StyleSheet, Dimensions } from "react-native";
import AuthScreenLayout from "@/components/AuthScreenLayout";
import AppText from "@/components/AppText";
import NextBtn from "@/components/buttons/NextBtn";

export default function ResetPasswordInfo() {
  const router = useRouter();

  return (
    <AuthScreenLayout>
      <View style={styles.container}>
        <AppText weight="bold" style={styles.title}>
          ¡Te enviamos un link para restablecer tu contraseña!
        </AppText>
        <AppText style={styles.subtitle}>
          Seguí los pasos de la página y volvé a iniciar sesión en la app. ¡Gracias por usar Melodía!
        </AppText>
        <NextBtn
          onPress={() => router.replace("/(auth)/login")}
        >
          Volver a iniciar sesión
        </NextBtn>
      </View>
    </AuthScreenLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    alignSelf: "center",
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    color: "#fff",
    fontSize: 24,
    textAlign: "center",
    marginBottom: 18,
    lineHeight: 32,
  },
  subtitle: {
    color: "#ccc",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 22,
  },
  button: {
    alignSelf: "center",
    width: "100%",
  },
});