import { Slot } from "expo-router";
import { View } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../context/auth-context";
import * as Font from "expo-font";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { UserProvider } from "@/context/user-context";
import { PlayerProvider } from "@/context/player-context";
import { PlaylistsProvider } from "@/context/playlist-context";

export default function RootLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    Font.loadAsync({
      "CircularStd-Black": require("../assets/fonts/CircularStd-Black.ttf"),
      "CircularStd-BlackItalic": require("../assets/fonts/CircularStd-BlackItalic.ttf"),
      "CircularStd-Bold": require("../assets/fonts/CircularStd-Bold.ttf"),
      "CircularStd-BoldItalic": require("../assets/fonts/CircularStd-BoldItalic.ttf"),
      "CircularStd-Book": require("../assets/fonts/CircularStd-Book.ttf"),
      "CircularStd-BookItalic": require("../assets/fonts/CircularStd-BookItalic.ttf"),
      "CircularStd-Medium": require("../assets/fonts/CircularStd-Medium.ttf"),
      "CircularStd-MediumItalic": require("../assets/fonts/CircularStd-MediumItalic.ttf"),
    }).then(() => setFontsLoaded(true));
  }, []);

  if (!fontsLoaded) {
    return <ActivityIndicator size="large" style={{ flex: 1 }} />;
  }

  return (
    <PlaylistsProvider>
      <UserProvider>
        <AuthProvider>
          <PlayerProvider>
            <SafeAreaProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
              <View style={{ flex: 1 }}>
                  <Slot />
                </View>
              </GestureHandlerRootView>
          </SafeAreaProvider>
          </PlayerProvider>
        </AuthProvider>
      </UserProvider>
    </PlaylistsProvider>
  );
}
