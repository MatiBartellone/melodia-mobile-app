import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingScreenLayout from "../../components/OnboardingScreenLayout";
import InputContainer from "@/components/InputContainer";
import { useOnboarding } from "../../context/onboarding-context";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

export default function OnboardingIndex() {
  const router = useRouter();
  const { setData } = useOnboarding();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function checkEmailAvailable(email: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_AUTH_URL}/auth/check-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (result.exists === true) {
        setError("El email ya está asociado a una cuenta de Melodía.");
        setLoading(false);
        return false;
      }
      return true;
    } catch (e) {
      setError("Error de red o inesperado");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSubmit(email: string) {
    const available = await checkEmailAvailable(email);
    console.log("EXPO_PUBLIC_VERIFY_EMAIL:", process.env.EXPO_PUBLIC_VERIFY_EMAIL);
    if (!available) return;
    if (process.env.EXPO_PUBLIC_VERIFY_EMAIL === "false") {
      setData({ email });
      router.push("/(onboarding)/step1");
      return;
    }

    await requestEmailVerification(email);
  }

  async function requestEmailVerification(email: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `${API_AUTH_URL}/auth/request-email-verification`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setError(result.detail || "Error al registrar usuario");
        return;
      }

      setData({ email });
      router.push("/(onboarding)/step1");
    } catch (e) {
      setError("Error de red o inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <OnboardingScreenLayout
      onBackPress={() => router.replace("/(auth)/register")}
      step={1}
    >
      <InputContainer
        label="¿Cuál es tu email?"
        placeholder="ejemplo@correo.com"
        helperText="Te enviaremos un código de verificación para continuar."
        buttonText={loading ? "Enviando..." : "Enviar código"}
        keyboardType="email-address"
        validationType="email"
        onNext={handleEmailSubmit}
        error={error ?? undefined}
        onChangeText={() => {
          if (error) setError(null);
        }}
      />
    </OnboardingScreenLayout>
  );
}
