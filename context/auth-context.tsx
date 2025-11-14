import React, { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";
import { notificationService } from "../services/notificationService";
import { useUser } from "./user-context";
import { resetSessionExpiredState, setForceLogoutCallback } from "../utils/fetchWithAuth";
import { usePlaylists } from "./playlist-context";
import { usePlaylistDetail } from "../components/playlist/playlistDetail/usePlaylistDetail";

type AuthContextType = {
  isSignedIn: boolean | undefined;
  signIn: () => void;
  signOut: () => void;
  logout: () => Promise<void>;
  recoveryEmail: string | null;
  login: (email: string, password: string) => Promise<any>;
};

const AuthContext = createContext<AuthContextType>({
  isSignedIn: false,
  signIn: () => {},
  signOut: () => {},
  logout: async () => {},
  recoveryEmail: null,
  login: async () => {},
});

export const useAuth = () => useContext(AuthContext);

function parseJwt(token: string) {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const payload = parseJwt(token);
  if (!payload || !payload.exp) return true;
  const now = Math.floor(Date.now() / 1000);
  return payload.exp < now;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState<boolean | undefined>(undefined);
  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null);
  const { clearUser } = useUser();
  const { reset } = usePlaylists();
  const { resetState } = usePlaylistDetail();

  // Función para forzar logout (será llamada desde fetchWithAuth)
  const forceLogout = async () => {
    await notificationService.clearLocalToken();
    await authService.clearTokens();
    clearUser();
    setIsSignedIn(false);
    reset();
    resetState();
    };

  // Conectar el callback con fetchWithAuth
  useEffect(() => {
    setForceLogoutCallback(forceLogout);
  }, []);

  // Verificar estado inicial
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const token = await authService.getAccessToken();
        if (!token) {
          setIsSignedIn(false);
          return;
        }

        if (isTokenExpired(token)) {
          try {
            await authService.refreshToken();
            setIsSignedIn(true);
          } catch (error) {
            await authService.clearTokens();
            setIsSignedIn(false);
          }
        } else {
          setIsSignedIn(true);
        }
      } catch (error) {
        setIsSignedIn(false);
      }
    };

    checkAuthStatus();
  }, []);

  useEffect(() => {
    if (isSignedIn) {
      notificationService.registerOnStartIfNeeded().catch(() => {});
    }
  }, [isSignedIn]);

  const login = async (email: string, password: string) => {
    try {
      const data = await authService.login(email, password);
      resetSessionExpiredState();
      setIsSignedIn(true);
      return data;
    } catch (error) {
      throw error;
    }
  };

  const signIn = () => setIsSignedIn(true);
  const signOut = () => setIsSignedIn(false);

  const logout = async () => {
    try {
      await notificationService.unregisterOnLogout().catch(() => {});
      await authService.logout();
      reset();
      clearUser();
      setIsSignedIn(false);
      resetSessionExpiredState();
      reset();
      resetState();
    } catch (error) {
      console.error("Error durante logout:", error);
      await authService.clearTokens();
      clearUser();
      setIsSignedIn(false);
      resetSessionExpiredState();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isSignedIn,
        signIn,
        signOut,
        logout,
        recoveryEmail,
        login,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}