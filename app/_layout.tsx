import { Stack } from "expo-router";
import { View, Platform } from "react-native";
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
import { LoadingProvider, useLoading } from "@/context/LoadingContext";
import { NotificationPreferencesProvider } from "@/context/notification-preferences-context";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

WebBrowser.maybeCompleteAuthSession();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const router = useRouter();

  const routeFromUrl = (url?: string) => {
    if (!url) return;
    try {
      console.log("[DEEPLINK] Routing from URL:", url);
      const withoutScheme = url.replace(/^[^:]+:\/\//, "");
      const segments = withoutScheme.split("/").filter(Boolean);

      let target: string | undefined;
      let id: string | undefined;

      if (segments.length >= 2) {
        target = segments[0];
        id = segments[1];
      } else {
        const parsed = Linking.parse(url);
        if (parsed.hostname && ["playlist", "user", "collection"].includes(parsed.hostname) && parsed.path) {
          target = parsed.hostname;
          id = parsed.path.replace(/^\//, "");
        }
      }

      console.log("[DEEPLINK] Resolved target/id:", target, id);
      if (!target || !id) return;

      switch (target) {
        case "collection":
          router.push({ pathname: "/(tabs)/collection/[collection_id]", params: { collection_id: id } });
          break;
        case "playlist":
          router.push({ pathname: "/(tabs-alt)/playlist/[playlistId]", params: { playlistId: id } });
          break;
        case "user":
          router.push({ pathname: "/(tabs-alt)/user/[user_id]", params: { user_id: id } });
          break;
        default:
          console.log("[DEEPLINK] Unknown target:", target);
      }
    } catch (e) {
      console.warn("[DEEPLINK] Failed to route from URL", url, e);
    }
  };

  useEffect(() => {
    // Android requires a channel with proper importance for heads-up alerts
    if (Platform.OS === "android") {
      Notifications.setNotificationChannelAsync("default", {
        name: "Default",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      }).catch((e) => console.warn("[NOTIFICATIONS] Channel setup error", e));
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const deepLink = response.notification.request.content.data.deep_link as string | undefined;
      console.log('[NOTIFICATIONS] User interacted with notification:', deepLink);
      if (deepLink) routeFromUrl(deepLink);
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
      const { path, queryParams, hostname } = Linking.parse(url);
      console.log("Parsed ->", { path, hostname, queryParams });

      if ((path === "reset-password" || hostname === "reset-password") && queryParams?.token) {
        router.push({
          pathname: "/(auth)/new_password" as any,
          params: { token: queryParams.token as string }
        });
        return;
      }

      if (path) {
        const [maybeTabs, target, id] = path.split("/");

        if (target === "playlist" && id) {
          router.replace(
            ("/(tabs-alt)/playlist/" + id) as `/(tabs-alt)/playlist/${string}`
          );
        } else if (target === "collection" && id) {
          router.replace("/(tabs)/collection/" + id as `/(tabs)/collection/${string}`);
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
                          <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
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

