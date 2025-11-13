import { Slot } from "expo-router";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../context/auth-context";
import * as Font from "expo-font";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { UserProvider } from "@/context/user-context";
import { PlayerProvider } from "@/context/player-context";
import { PlaylistsProvider } from "@/context/playlist-context";
import { LibraryProvider } from "@/context/library-context";
import * as Linking from "expo-linking";
import * as Notifications from 'expo-notifications';
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { LoadingProvider, useLoading } from "@/contexts/LoadingContext";
import { NotificationPreferencesProvider } from "@/context/notification-preferences-context";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const deepLink = response.notification.request.content.data.deep_link;
      console.log('[NOTIFICATIONS] User interacted with notification:', deepLink);
    });

    const receivedSubscription = Notifications.addNotificationReceivedListener(notification => {
      const deepLink = notification.request.content.data.deep_link;
      console.log('[NOTIFICATIONS] Notification received in foreground:', deepLink);
    });

    return () => {
      subscription.remove();
      receivedSubscription.remove();
    };
  }, []);

  useEffect(() => {
    const handleDeepLink = ({ url }: { url: string }) => {
      console.log("Deep link recibido:", url);
      const { path, queryParams } = Linking.parse(url);
      console.log("Parsed ->", path, queryParams);

      if (path) {
        const [maybeTabs, target, id] = path.split("/");
        if (target === "playlist" && id) {
          router.replace(
            ("/(tabs-alt)/playlist/" + id) as `/(tabs-alt)/playlist/${string}`
          );
        } else if (target === "search") {
          router.replace("/(tabs)/search");
        }
      }
    };

    const subscription = Linking.addEventListener("url", handleDeepLink);

    // si la app se abrió desde cero con un deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log("Deep link recibido al abrir la app:", url);
        handleDeepLink({ url });
      }
    });

    return () => subscription.remove();
  }, [router]);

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
    <LoadingProvider>
      <PlaylistsProvider>
        <LibraryProvider>
          <UserProvider>
            <AuthProvider>
              <PlayerProvider>
                <SafeAreaProvider>
                  <GestureHandlerRootView style={{ flex: 1 }}>
                    <BottomSheetModalProvider>
                      <NotificationPreferencesProvider>
                        <View style={{ flex: 1 }}>
                          <LoadingSpinnerWrapper />
                          <Slot />
                        </View>
                      </NotificationPreferencesProvider>
                    </BottomSheetModalProvider>
                  </GestureHandlerRootView>
                </SafeAreaProvider>
              </PlayerProvider>
            </AuthProvider>
          </UserProvider>
        </LibraryProvider>
      </PlaylistsProvider>
    </LoadingProvider>
  );
}

function LoadingSpinnerWrapper() {
  const { isLoading } = useLoading();
  return <LoadingSpinner visible={isLoading} />;
}

