import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import { View, Dimensions, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import SelectableButton from "@/components/buttons/SelectableBtn";
import { useOnboarding } from "../../context/onboarding-context";

const GENRES = [
  { label: "Femenino", value: "female" },
  { label: "Masculino", value: "male" },
  { label: "No binario", value: "non_binary" },
  { label: "Otro", value: "other" },
  { label: "Prefiero no compartirlo", value: "prefer_not_to_say" },
];

export default function OnboardingStep4() {
  const { data, setData } = useOnboarding();
  const router = useRouter();

  const handleSelect = (genre: string) => {
    setData({ genre });
    router.push("/(onboarding)/step5");
  };

  return (
    <OnboardingLayout step={4}>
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
        {GENRES.map((genre) => (
          <SelectableButton
            key={genre.value}
            title={genre.label}
            selected={data.genre === genre.value}
            onPress={() => handleSelect(genre.value)}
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
