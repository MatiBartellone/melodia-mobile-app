import { Alert } from "react-native";
import { router } from "expo-router";
import { authService } from "../services/authService";

// Variable global para evitar múltiples sesiones expiradas
let sessionExpiredHandled = false;
let isShowingAlert = false;

// Callback para forzar logout en el contexto
let forceLogoutCallback: (() => Promise<void>) | null = null;

export const setForceLogoutCallback = (callback: () => Promise<void>) => {
  forceLogoutCallback = callback;
};

const handleSessionExpired = async () => {
  if (!isShowingAlert && !sessionExpiredHandled) {
    isShowingAlert = true;
    sessionExpiredHandled = true;

    // Limpiar tokens primero
    await authService.clearTokens();
    
    // Forzar logout en el contexto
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
  let accessToken = await authService.getAccessToken();
  
  // Si no hay token desde el inicio, no hacer la petición
  if (!accessToken) {
    throw new Error("No authenticated");
  }

  let response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401 && !sessionExpiredHandled) {    
    try {
      const newTokens = await authService.refreshToken();

      // Reintentar con el nuevo token
      response = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${newTokens.access_token}`,
        },
      });
            
    } catch (e) {
      await handleSessionExpired();
      throw new Error("Sesión expirada. Por favor, inicia sesión nuevamente.");
    }
  }

  return response;
}

// Función para resetear el estado cuando el usuario haga login exitoso
export const resetSessionExpiredState = () => {
  sessionExpiredHandled = false;
  isShowingAlert = false;
};

export default fetchWithAuth;