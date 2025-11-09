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
  const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
  let bearerToken = await authService.getAccessToken();
  let response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${bearerToken}`,
    },
  });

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
        const debugHdr = response.headers.get('X-Auth-Debug');
        const reasonHdr = response.headers.get('X-Auth-Reason');
        if (debugHdr) console.log(`🧪 playback auth debug: ${debugHdr}${reasonHdr ? ' ('+reasonHdr+')' : ''}`);

        // Transient handling: playback queue may 401 until useraccount exists/activates.
        // Retry a few times for queue endpoints when reason indicates user-not-found/inactive OR unknown.
        const isQueueEndpoint = url.includes('/queue/');
  const isTransientPlaybackAuth = reasonHdr === 'user-not-found' || reasonHdr === 'user-inactive' || reasonHdr === 'unknown' || reasonHdr === 'db-error';
        if (isQueueEndpoint && isTransientPlaybackAuth) {
          const attempts = 3;
          for (let i = 0; i < attempts; i++) {
            const delay = 250 * (i + 1);
            console.log(`⏳ Transient 401 on queue (${reasonHdr}), retrying in ${delay}ms... [${i+1}/${attempts}]`);
            await sleep(delay);
            const retryRes = await fetch(url, {
              ...options,
              headers: {
                ...(options.headers || {}),
                Authorization: `Bearer ${newTokens.access_token}`,
              },
            });
            if (retryRes.ok) return retryRes;
            response = retryRes; // keep the latest for header inspection/final handling
          }
        }

        // Decide whether to force logout depending on reason.
        const forceable = reasonHdr === 'token-invalid' || reasonHdr === 'user-inactive';
        if (!options.suppressSessionAlert && forceable) {
          await handleSessionExpired();
          throw new Error("Sesión expirada.");
        } else {
          console.log(`⚠️ Skipping logout (reason=${reasonHdr || 'unknown'}, suppress=${!!options.suppressSessionAlert})`);
          // Return 401 response so caller can choose what to do.
          return response;
        }
      }
    } catch (e) {
      console.log(
        "❌ Error message:",
        e instanceof Error ? e.message : "Unknown error"
      );
      let lastReason: string | null = null;
      try {
        const debugHdr = response?.headers?.get && response.headers.get('X-Auth-Debug');
        const reasonHdr = response?.headers?.get && response.headers.get('X-Auth-Reason');
        lastReason = reasonHdr || null;
        if (debugHdr) console.log(`🧪 playback auth debug: ${debugHdr}${reasonHdr ? ' ('+reasonHdr+')' : ''}`);
        // Optional transient retry also in this path (e.g., refresh failed but we still saw a 401 with reason)
        const isQueueEndpoint = url.includes('/queue/');
  const isTransientPlaybackAuth = reasonHdr === 'user-not-found' || reasonHdr === 'user-inactive' || reasonHdr === 'unknown' || reasonHdr === 'db-error';
        if (isQueueEndpoint && isTransientPlaybackAuth) {
          const attempts = 2;
          for (let i = 0; i < attempts; i++) {
            const delay = 250 * (i + 1);
            console.log(`⏳ Transient 401 on queue (${reasonHdr}), retrying (no-refresh path) in ${delay}ms... [${i+1}/${attempts}]`);
            await sleep(delay);
            const retryRes = await fetch(url, {
              ...options,
              headers: {
                ...(options.headers || {}),
                Authorization: `Bearer ${bearerToken}`,
              },
            });
            if (retryRes.ok) return retryRes;
            response = retryRes;
          }
        }
      } catch {}
      const forceable = lastReason === 'token-invalid' || lastReason === 'user-inactive';
      if (!options.suppressSessionAlert && forceable) {
        await handleSessionExpired();
        throw new Error("Sesión expirada.");
      } else {
        console.log(`⚠️ Skipping logout after refresh failure (reason=${lastReason || 'unknown'}, suppress=${!!options.suppressSessionAlert})`);
        return response;
      }
    }
  }

  return response;
}

// Función para resetear el estado cuando el usuario haga login exitoso
export const resetSessionExpiredState = () => {
  isShowingAlert = false;
};

export default fetchWithAuth;
