import { COLORS } from "@/constants/colors";
import { Stack } from "expo-router";
import { useUser } from "@/context/user-context";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

export default function CreateStackLayout() {
  const { user } = useUser();
  const router = useRouter();

  // Redirect non-artist users away from the create section to prevent direct access
  useEffect(() => {
    if (user && user.role && user.role !== "artist") {
      router.replace("/(tabs)");
    }
  }, [user, router]);

  // If user role is unknown yet, render an empty container to avoid flicker.
  if (!user || !user.role) return <View style={{ flex: 1, backgroundColor: COLORS.background }} />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        gestureEnabled: true,
        gestureDirection: "horizontal",
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="my-content" />
      <Stack.Screen name="create-collection" />
      <Stack.Screen name="upload-song" />
      <Stack.Screen name="publish" />
      <Stack.Screen name="schedule" />
    </Stack>
  );
}