import React, { useState } from "react";
import { useRouter } from "expo-router";
import { commonAuthStyles } from "@/assets/styles/auth.styles";
import InputContainer from "@/components/InputContainer";
import { useAuth } from "../../context/auth-context";
import AuthScreenLayout from "@/components/AuthScreenLayout";
import { Dimensions, TouchableOpacity, View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import AppText from "@/components/AppText";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

export default function ForgotPassword() {
  const router = useRouter();
  const { setRecoveryEmail } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCheckEmail = async (email: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_AUTH_URL}/check-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      console.log("Check email response:", result);
      if (result.exists === false) {
        setError("El email no está asociado a ninguna cuenta de Melodía.");
        setLoading(false);
        return;
      } else {
        setRecoveryEmail(email);
        router.push("/(auth)/reset_password");
      }
    } catch (e) {
      setError("Error de red o inesperado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreenLayout>
      <View style={[styles.container, { width: "90%" }]}>
        <TouchableOpacity style={styles.iconWrapper} onPress={router.back}>
          <Feather name="arrow-left" size={30} color="#fff" />
        </TouchableOpacity>
        <AppText weight="medium" style={styles.title}>
          Recuperar contraseña
        </AppText>
      </View>
      <View
        style={[
          commonAuthStyles.container,
          { width: "90%", justifyContent: "flex-start", paddingVertical: 20 },
        ]}
      >
        <View style={styles.content}>
          <InputContainer
            label="Ingresa tu email"
            placeholder="ejemplo@correo.com"
            helperText="Te enviaremos un enlace para restablecer tu contraseña."
            buttonText={loading ? "Enviando": "Enviar enlace"}
            keyboardType="email-address"
            validationType="email"
            onNext={handleCheckEmail}
            error={error ?? undefined}
            onChangeText={() => {
              if (error) setError(null);
            }}
          />
        </View>
      </View>
    </AuthScreenLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  iconWrapper: {
    position: "absolute",
    left: 0,
  },
  title: {
    color: "#fff",
    fontSize: 18,
  },
  content: {
    width: width * 0.9,
  },
});
