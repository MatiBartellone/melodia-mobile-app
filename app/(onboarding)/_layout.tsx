import { Stack } from "expo-router";
import { OnboardingProvider } from "../../context/onboarding-context";

export default function OnboardingStackLayout() {
  return (
    <OnboardingProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
          gestureEnabled: true,
          gestureDirection: "horizontal",
          contentStyle: { backgroundColor: "#000000" },
        }}
      />
    </OnboardingProvider>
  );
}
