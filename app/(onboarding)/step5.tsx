import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import { View, Dimensions, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import SelectableButton from "@/components/buttons/SelectableBtn";
import { useOnboarding } from "../../context/onboarding-context";

const GENDERS = [
  { label: "Femenino", value: "female" },
  { label: "Masculino", value: "male" },
  { label: "No binario", value: "non_binary" },
  { label: "Otro", value: "other" },
  { label: "Prefiero no compartirlo", value: "prefer_not_to_say" },
];

export default function OnboardingStep4() {
  const { data, setData } = useOnboarding();
  const router = useRouter();

  const handleSelect = (gender: string) => {
    setData({ gender });
    if (data.role === "artist") {
      router.push("/(onboarding)/step6-artist");
    } else {
      router.push("/(onboarding)/step6-listener");
    }
  };

  return (
    <OnboardingLayout step={6}>
      <AppText
        weight="bold"
        style={{
          fontSize: 36,
          color: "#fff",
          lineHeight: 45,
        }}
      >
        ¿Con qué género te identificas?
      </AppText>
      <View style={styles.buttonsContainer}>
        {GENDERS.map((gender) => (
          <SelectableButton
            key={gender.value}
            title={gender.label}
            selected={data.gender === gender.value}
            onPress={() => handleSelect(gender.value)}
            style={styles.button}
          />
        ))}
      </View>
    </OnboardingLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  buttonsContainer: {
    width: width * 0.9,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    marginTop: 20,
    // gap: 10, // Si tu versión de React Native lo soporta
  },
  button: {
    margin: 5, // 5 arriba, abajo, izq, der = 10 de gap entre botones
    minWidth: 100, // Opcional: para que no sean muy chicos
  },
});
