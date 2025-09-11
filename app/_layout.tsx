import { Slot } from "expo-router";
import { View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthProvider } from "../context/auth-context";
import * as Font from "expo-font";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { COLORS } from "../constants/colors";

export default function RootLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const insets = useSafeAreaInsets();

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
    <AuthProvider>
      <View style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          }}
        >
          <Slot />
        </View>
      </View>
    </AuthProvider>
  );
}