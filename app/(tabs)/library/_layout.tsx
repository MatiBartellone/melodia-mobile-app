import { Stack } from "expo-router";

export default function LibraryStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        gestureEnabled: true,
        gestureDirection: "horizontal",
        contentStyle: { backgroundColor: "#0B0B0B" },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="[playlistId]" />
    </Stack>
  );
}
