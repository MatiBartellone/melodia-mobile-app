import React from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import { View, Dimensions, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import GhostBtn from "@/components/buttons/GhostBtn";
import { useOnboarding } from "../../context/onboarding-context";

export default function OnboardingStep5() {
  const { data, setData } = useOnboarding();
  const router = useRouter();

  const handleSelect = (role: "listener" | "artist") => {
    setData({ role });
    if (role === "listener") {
      router.push("/(onboarding)/step6-listener");
    } else {
      router.push("/(onboarding)/step6-artist");
    }
  };

  return (
    <OnboardingLayout step={5}>
      <AppText
        weight="bold"
        style={{
          fontSize: 36,
          color: "#fff",
          lineHeight: 45,
        }}
      >
        ¿Cómo vas a usar Melodía?
      </AppText>
      <View style={styles.buttonsContainer}>
        <GhostBtn onPress={() => handleSelect("listener")}>Soy oyente</GhostBtn>
        <GhostBtn onPress={() => handleSelect("artist")}>Soy artista</GhostBtn>
      </View>
    </OnboardingLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  buttonsContainer: {
    width: width * 0.8,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 30,
    gap: 15,
  },
});
