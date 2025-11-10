import { useRouter } from "expo-router";
import VerifyCodeInput from "../../components/VerifyCodeInput";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import AppText from "@/components/AppText";
import NextBtn from "@/components/buttons/NextBtn";
import { useEffect, useState } from "react";
import { COLORS } from "@/constants/colors";
import { useOnboarding } from "@/context/onboarding-context";
import { View } from "react-native";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/auth" || "http://localhost:8001";

export default function OnboardingVerifyCode() {
  const router = useRouter();
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const { data } = useOnboarding();

  const handleSubmit = async () => {
    if (process.env.EXPO_PUBLIC_VERIFY_EMAIL === "false") {
      router.push("/(onboarding)/step2");
      return;
    }
    if (code.join("").length !== 6) {
      setError("Debes ingresar los 6 dígitos.");
      return;
    }
    setError("");
    try {
      const response = await fetch(`${API_AUTH_URL}/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.email,
          code: code.join(""),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.detail || "Código incorrecto o expirado.");
        return;
      }
      router.push("/(onboarding)/step2");
    } catch (e) {
      setError("Error de red o inesperado");
    }
  };

  useEffect(() => {
    if (error && code.join("").length < 6) {
      setError("");
    }
  }, [code.join("")]);

  return (
    <OnboardingLayout step={2}>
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
      <View style={{ alignItems: "center" }}>
        <NextBtn
          onPress={handleSubmit}
          disabled={code.join("").length !== 6}
        >
          Verificar
        </NextBtn>
        {error ? (
          <AppText
            style={{
              color: COLORS.error,
              marginTop: 10,
              fontSize: 13,
              textAlign: "center",
            }}
          >
            {error}
          </AppText>
        ) : null}
      </View>
    </OnboardingLayout>
  );
}
