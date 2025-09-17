import React, { useState } from "react";
import { useRouter } from "expo-router";
import { View, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import InputContainer from "@/components/InputContainer";
import { useAuth, authService } from "../../context/auth-context";
import AuthScreenLayout from "@/components/AuthScreenLayout";
import AppText from "@/components/AppText";
import { commonAuthStyles } from "@/assets/styles/auth.styles";
import * as SecureStore from "expo-secure-store";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LoginIndex() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setIsLoading(true);
      setEmailError("");
      setPasswordError("");

      if (!isValidEmail(email)) {
        setEmailError("Por favor, ingresa un email válido.");
        return;
      }

      const response = await authService.login({ email, password });

      await SecureStore.setItemAsync("access_token", response.access_token);
      await SecureStore.setItemAsync("refresh_token", response.refresh_token);

      signIn();
      router.replace("/(tabs)");
    } catch (error: any) {
      let backendMessage = "";

      if (error.response && typeof error.response.json === "function") {
        try {
          const errorData = await error.response.json();
          backendMessage = errorData.detail || errorData.message || "";
        } catch {
          // fallback
        }
      } else if (error.message) {
        const [, message] = error.message.split("|");
        backendMessage = message || error.message;
      }

      if (backendMessage) {
        setPasswordError(backendMessage);
      } else {
        setPasswordError("Error de conexión. Intenta nuevamente.");
      }
    }
  };

  return (
    <AuthScreenLayout>
      <View style={[styles.container, { width: "90%" }]}>
        <TouchableOpacity style={styles.iconWrapper} onPress={router.back}>
          <Feather name="arrow-left" size={30} color="#fff" />
        </TouchableOpacity>
        <AppText weight="medium" style={styles.title}>
          Iniciar sesión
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
            label="Email"
            placeholder="ejemplo@correo.com"
            hideNextBtn
            keyboardType="email-address"
            validationType="email"
            error={emailError}
            onChangeText={(value) => {
              setEmail(value);
              if (emailError) setEmailError("");
              if (passwordError) setPasswordError("");
            }}
            onNext={(value) => {
              setEmail(value);
            }}
            disableValidationMessages
          />
          <InputContainer
            label="Contraseña"
            placeholder="********"
            buttonText={"Iniciar sesión"}
            error={passwordError}
            onChangeText={(value) => {
              setPassword(value);
              if (passwordError) setPasswordError("");
              if (emailError) setEmailError("");
            }}
            onNext={(value) => {
              setPassword(value);
              handleLogin();
            }}
            disableValidationMessages
          />
          <TouchableOpacity
            style={{ marginTop: 20, alignSelf: "center" }}
            onPress={() => router.push("/(auth)/forgot_password")}
          >
            <AppText weight="bold" style={{ color: "#fff", textDecorationLine: "underline" }}>
              ¿Olvidaste tu contraseña?
            </AppText>
          </TouchableOpacity>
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
