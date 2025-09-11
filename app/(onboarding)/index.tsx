import React from "react";
import { useRouter } from "expo-router";
import OnboardingScreenLayout from "../../components/OnboardingScreenLayout";
import InputContainer from "@/components/InputContainer";
import { useOnboarding } from "../../context/onboarding-context";

export default function OnboardingIndex() {
  const router = useRouter();
  const { setData } = useOnboarding();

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
        onNext={(value) => {
          setData({ email: value });
          router.push("/(onboarding)/step2");
        }}
      />
    </OnboardingScreenLayout>
  );
}
