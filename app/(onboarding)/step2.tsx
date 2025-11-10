import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import InputContainer from "@/components/InputContainer";
import { useOnboarding } from "@/context/onboarding-context";
import { View } from "react-native";
import AppText from "@/components/AppText";

const passwordHelper = [
  "Al menos 8 caracteres",
  "Una mayúscula",
  "Una minúscula",
  "Un número",
  "Un caracter especial",
];

export default function OnboardingStep2() {
  const router = useRouter();
  const { data, setData } = useOnboarding();

  return (
    <OnboardingLayout step={3}>
      <InputContainer
        label="Crea una contraseña"
        placeholder="********"
        value={data.password}
        validationType="password"
        helperText={
          <View style={{ marginTop: 8 }}>
            <AppText style={{ color: "#ccc", fontSize: 13, marginBottom: 4 }}>
              La contraseña debe tener:
            </AppText>
            <View style={{ marginLeft: 1 }}>
              {passwordHelper.map((item, idx) => (
                <AppText
                  key={idx}
                  style={{ color: "#ccc", fontSize: 13, marginBottom: 2 }}
                >
                  {"\u2027"} {item}
                </AppText>
              ))}
            </View>
          </View>
        }
        buttonText="Siguiente"
        keyboardType="default"
        onNext={(value) => {
          setData({ password: value, provider: "local" });
          router.push("/(onboarding)/step3");
        }}
      />
    </OnboardingLayout>
  );
}
