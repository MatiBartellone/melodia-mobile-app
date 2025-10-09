import { Stack } from "expo-router";
import { PlaylistsProvider } from "@/context/playlist-context";
export default function LibraryStackLayout() {
  return (
    <PlaylistsProvider>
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
    </PlaylistsProvider>
  );
}
