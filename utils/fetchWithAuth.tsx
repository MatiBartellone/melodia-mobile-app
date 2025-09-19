import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { authService } from "../context/auth-context";

async function fetchWithAuth(url: string, options: any = {}) {
  let accessToken = await SecureStore.getItemAsync("access_token");
  let response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    // Intentar refresh
    try {
      const newTokens = await authService.refreshToken();
      await SecureStore.setItemAsync("access_token", newTokens.access_token);
      await SecureStore.setItemAsync("refresh_token", newTokens.refresh_token);

      // Reintentar la request original con el nuevo access_token
      accessToken = newTokens.access_token;
      response = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${accessToken}`,
        },
      });
    } catch (e) {
      // Refresh falló: desloguear
      await SecureStore.deleteItemAsync("access_token");
      await SecureStore.deleteItemAsync("refresh_token");
      router.replace("/(auth)");
      throw new Error("Sesión expirada. Por favor, inicia sesión nuevamente.");
    }
  }

  return response;
}

export default fetchWithAuth;