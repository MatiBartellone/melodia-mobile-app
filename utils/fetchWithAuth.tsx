import { authService } from "../services/authService";
import { useSessionHandler } from "../hooks/useSessionHandler";

async function fetchWithAuth(url: string, options: any = {}) {
  let accessToken = await authService.getAccessToken();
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

      // Reintentar la request original con el nuevo access_token
      response = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${newTokens.access_token}`,
        },
      });
    } catch (e) {
      // Refresh falló: desloguear
      const { handleSessionExpired } = useSessionHandler();
      handleSessionExpired();
      
      throw new Error("Sesión expirada. Por favor, inicia sesión nuevamente.");
    }
  }

  return response;
}

export default fetchWithAuth;