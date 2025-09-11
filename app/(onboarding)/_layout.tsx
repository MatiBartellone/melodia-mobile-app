import { Stack } from "expo-router";
import { OnboardingProvider } from "../../context/onboarding-context";

export default function OnboardingStackLayout() {
  return (
    <OnboardingProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </OnboardingProvider>
  );
}