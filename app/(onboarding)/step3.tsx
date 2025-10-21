import React, { useEffect } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import { View, Dimensions, StyleSheet } from "react-native";
import AppText from "@/components/AppText";
import GhostBtn from "@/components/buttons/GhostBtn";
import { useOnboarding } from "../../context/onboarding-context";

export default function OnboardingStep5() {
  const router = useRouter();
  const { data, setData } = useOnboarding();
  const { fullname, email, googleData } = useLocalSearchParams<
    { fullname?: string; email: string; googleData: string }
  >();

  useEffect(() => {
    if (email && googleData) {
      setData({ full_name: fullname || "", email, provider: "google", googleData: JSON.parse(googleData as string) });
    }
  }, [fullname, email, googleData, setData]);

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
        ¿Cómo vas a usar Melodía?
      </AppText>
      <View style={styles.buttonsContainer}>
        <GhostBtn
          onPress={() => {
            setData({ role: "listener" });
            router.push("/(onboarding)/step4");
          }}
        >
          Soy oyente
        </GhostBtn>
        <GhostBtn
          onPress={() => {
            setData({ role: "artist" });
            router.push("/(onboarding)/step4");
          }}
        >
          Soy artista
        </GhostBtn>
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
