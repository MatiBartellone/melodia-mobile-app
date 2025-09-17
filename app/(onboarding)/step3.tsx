import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import { View, Dimensions, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import GhostBtn from "@/components/buttons/GhostBtn";
import { useOnboarding } from "../../context/onboarding-context";
import * as SecureStore from "expo-secure-store";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

export default function OnboardingStep5() {
  const router = useRouter();
  const { data, setData } = useOnboarding();
  const [error, setError] = useState<string | null>(null);

  const handleAuthRegister = async (role: "listener" | "artist") => {
    setError(null);
    try {
      const response = await fetch(`${API_AUTH_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          role,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.detail || "Error al registrar usuario");
        return;
      }

      const { access_token, refresh_token } = await response.json();
      console.log("Tokens recibidos:", access_token, refresh_token);

      try {
        await SecureStore.setItemAsync("access_token", access_token);
        await SecureStore.setItemAsync("refresh_token", refresh_token);
        console.log("Tokens guardados en SecureStore");
      } catch (e) {
        console.log("Error guardando en SecureStore:", e);
        setError("No se pudo guardar el token de sesión");
        return;
      }

      setData({ role });
      router.push("/(onboarding)/step4");
      console.log("Navegación realizada");
    } catch (e) {
      setError("Error de red o inesperado");
    }
  };

  return (
    <OnboardingLayout step={3}>
      <AppText
        weight="bold"
        style={{
          fontSize: 36,
          color: "#fff",
          lineHeight: 45,
        }}
      >
        ¿Cómo vas a usar Melodía?
      </AppText>
      <View style={styles.buttonsContainer}>
        <GhostBtn onPress={() => handleAuthRegister("listener")}>
          Soy oyente
        </GhostBtn>
        <GhostBtn onPress={() => handleAuthRegister("artist")}>
          Soy artista
        </GhostBtn>
      </View>
    </OnboardingLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  buttonsContainer: {
    width: width * 0.8,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 30,
    gap: 15,
  },
});
