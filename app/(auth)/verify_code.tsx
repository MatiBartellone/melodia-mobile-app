import React, { useState } from "react";
import { useRouter } from "expo-router";
import { commonAuthStyles } from "@/assets/styles/auth.styles";
import InputContainer from "@/components/InputContainer";
import { useAuth } from "../../context/auth-context";
import AuthScreenLayout from "@/components/AuthScreenLayout";
import { Dimensions, TouchableOpacity, View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import AppText from "@/components/AppText";
import VerifyCodeInput from "@/components/VerifyCodeInput";
import NextBtn from "@/components/buttons/NextBtn";
import { COLORS } from "@/constants/colors";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

export default function ForgotPassword() {
  const router = useRouter();
  const { setRecoveryEmail } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState(["", "", "", "", "", ""]);

  const handleSubmit = () => {
    const codeStr = code.join("");
    if (codeStr.length !== 6) {
      setError("Debes ingresar los 6 dígitos.");
      return;
    }
    setError("");
    // ...tu lógica de submit...
  };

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
        router.push("/(auth)/verify_code");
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
          <AppText
            weight="bold"
            style={{
              fontSize: 28,
              color: "#fff",
              lineHeight: 30,
              textAlign: "left",
            }}
          >
            Ingresa el código enviado al email anterior
          </AppText>
          <VerifyCodeInput code={code} setCode={setCode} />
          <NextBtn onPress={handleSubmit} disabled={code.join("").length !== 6}>
            Verificar
          </NextBtn>
          {error ? (
            <AppText
              style={{ color: COLORS.error, marginTop: 10, fontSize: 14 }}
            >
              {error}
            </AppText>
          ) : null}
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
