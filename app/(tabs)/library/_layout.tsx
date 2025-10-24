import { COLORS } from "@/constants/colors";
import { Stack } from "expo-router";
import { usePlaylists } from "@/context/playlist-context";
import { useEffect } from "react";

export default function LibraryStackLayout() {
  const { refresh } = usePlaylists();
  useEffect(() => {
    refresh();
  }, []);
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
      <Stack.Screen name="[playlistId]" />
    </Stack>
  );
}
