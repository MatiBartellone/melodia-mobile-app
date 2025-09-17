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

  const handleCheckEmail = async (email: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_AUTH_URL}/auth/check-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      console.log('Check email response:', result);
      if (result.exists === true) {
        setError("Este email ya está en uso.");
        setLoading(false);
        return;
      } else {
        setData({ email });
        router.push("/(onboarding)/step2");
      }
    } catch (e) {
      setError("Error de red o inesperado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <OnboardingScreenLayout
      onBackPress={() => router.replace("/(auth)/register")}
      step={1}
    >
      <InputContainer
        label="¿Cuál es tu email?"
        placeholder="ejemplo@correo.com"
        helperText="Tendrás que confirmar esta dirección de email más tarde."
        buttonText="Siguiente"
        keyboardType="email-address"
        validationType="email"
        onNext={handleCheckEmail}
        error={error ?? undefined}
        onChangeText={() => { if (error) setError(null); }}
      />
    </OnboardingScreenLayout>
  );
}
