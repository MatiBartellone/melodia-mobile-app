import { Alert } from "react-native";
import { router } from "expo-router";
import { authService } from "../services/authService";

let isShowingAlert = false;

// Callback para forzar logout en el contexto
let forceLogoutCallback: (() => Promise<void>) | null = null;

export const setForceLogoutCallback = (callback: () => Promise<void>) => {
  forceLogoutCallback = callback;
};

const handleSessionExpired = async () => {
  console.log("🔴 handleSessionExpired called");
  if (!isShowingAlert) {
    isShowingAlert = true;
    console.log("🔴 Clearing tokens and showing alert");

    await authService.clearTokens();

    if (forceLogoutCallback) {
      await forceLogoutCallback();
    }

    Alert.alert(
      "Sesión expirada",
      "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.",
      [
        {
          text: "OK",
          onPress: () => {
            isShowingAlert = false;
            router.replace("/(auth)/login");
          },
        },
      ],
      { cancelable: false }
    );
  }
};

async function fetchWithAuth(url: string, options: any = {}) {
  let bearerToken = await authService.getAccessToken();
  let response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${bearerToken}`,
    },
  });

  console.log(`📡 First response status: ${response.status}`);

  if (response.status === 401) {
    console.log("🟡 Got 401, attempting token refresh...");

    try {
      console.log("🔄 Calling authService.refreshToken()");
      const newTokens = await authService.refreshToken();

      if (!newTokens?.access_token) {
        console.log("❌ Refresh response missing access_token:", newTokens);
        throw new Error("Invalid refresh response");
      }

      console.log(`✅ Refresh successful, new token exists`);

      response = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${newTokens.access_token}`,
        },
      });

      if (response.status === 401) {
        await handleSessionExpired();
        throw new Error("Sesión expirada.");
      }
    } catch (e) {
      console.log(
        "❌ Error message:",
        e instanceof Error ? e.message : "Unknown error"
      );
      await handleSessionExpired();
      throw new Error("Sesión expirada.");
    }
  }

  return response;
}

// Función para resetear el estado cuando el usuario haga login exitoso
export const resetSessionExpiredState = () => {
  isShowingAlert = false;
};

export default fetchWithAuth;
