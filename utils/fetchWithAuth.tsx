import { Alert } from "react-native";
import { router } from "expo-router";
import { authService } from "../services/authService";

let sessionExpiredHandled = false;
let isShowingAlert = false;

// Callback para forzar logout en el contexto
let forceLogoutCallback: (() => Promise<void>) | null = null;

export const setForceLogoutCallback = (callback: () => Promise<void>) => {
  forceLogoutCallback = callback;
};

const handleSessionExpired = async () => {
  console.log("🔴 handleSessionExpired called");
  if (!isShowingAlert && !sessionExpiredHandled) {
    isShowingAlert = true;
    sessionExpiredHandled = true;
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
  console.log(`🔵 fetchWithAuth: Starting request to ${url}`);
  
  let accessToken = await authService.getAccessToken();
  console.log(`🔑 Access token exists: ${!!accessToken}`);
  console.log(`🔑 Access token (first 20 chars): ${accessToken}...`);

  console.log(`🌐 Making first request to ${url}`);
  let response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${accessToken}`,
    },
  });

  console.log(`📡 First response status: ${response.status}`);

  if (response.status === 401 && !sessionExpiredHandled) {
    console.log("🟡 Got 401, attempting token refresh...");
    
    try {
      console.log("🔄 Calling authService.refreshToken()");
      const newTokens = await authService.refreshToken();
      console.log(`✅ Refresh successful, new token exists: ${!!newTokens.access_token}`);
      console.log(`🔑 New access token (first 20 chars): ${newTokens.access_token?.substring(0, 20)}...`);

      // Reintentar con el nuevo token
      console.log(`🌐 Retrying request to ${url} with new token`);
      response = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${newTokens.access_token}`,
        },
      });
      
      console.log(`📡 Retry response status: ${response.status}`);
            
    } catch (e) {
      console.log("❌ Token refresh failed:", e);
      await handleSessionExpired();
      throw new Error("Sesión expirada.");
    }
  }

  console.log(`✅ fetchWithAuth completed for ${url} with status: ${response.status}`);
  return response;
}

// Función para resetear el estado cuando el usuario haga login exitoso
export const resetSessionExpiredState = () => {
  console.log("🔄 Resetting session expired state");
  sessionExpiredHandled = false;
  isShowingAlert = false;
};

export default fetchWithAuth;