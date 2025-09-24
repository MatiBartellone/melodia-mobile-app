import React, { createContext, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { useUser } from "./user-context";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

type AuthContextType = {
  isSignedIn: boolean | undefined;
  signIn: () => void;
  signOut: () => void;
  logout: () => Promise<void>;
  recoveryEmail: string | null;
  setRecoveryEmail: (email: string | null) => void;
};

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

const AuthContext = createContext<AuthContextType>({
  isSignedIn: false,
  signIn: () => {},
  signOut: () => {},
  logout: async () => {},
  recoveryEmail: null,
  setRecoveryEmail: (email: string | null) => {},
});

export const useAuth = () => useContext(AuthContext);

export const authService = {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const response = await fetch(`${API_AUTH_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        let errorMessage = "Error en el login";
        try {
          const errorData = await response.json();
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = `Error ${response.status}: ${response.statusText}`;
        }

        throw new Error(`${response.status}|${errorMessage}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof Error && error.message.includes("Failed to fetch")) {
        throw error;
      }

      throw error;
    }
  },

  async refreshToken(): Promise<LoginResponse> {
    const refresh_token = await SecureStore.getItemAsync("refresh_token");
    if (!refresh_token) throw new Error("No refresh token available");
    const response = await fetch(`${API_AUTH_URL}/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ refresh_token }),
    });
    if (!response.ok) {
      throw new Error("Failed to refresh token");
    }
    return await response.json();
  },
};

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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState<boolean | undefined>(undefined);
  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null);
  const { clearUser } = useUser();

  // Refresca el token si está expirado al iniciar la app
  useEffect(() => {
    const checkAndRefreshToken = async () => {
      const token = await SecureStore.getItemAsync("access_token");
      if (!token) {
        setIsSignedIn(false);
        return;
      }
      const payload = parseJwt(token);
      const now = Math.floor(Date.now() / 1000);
      if (payload && payload.exp && payload.exp < now) {
        // Token expirado, intenta refrescar
        try {
          const data = await authService.refreshToken();
          await SecureStore.setItemAsync("access_token", data.access_token);
          await SecureStore.setItemAsync("refresh_token", data.refresh_token);
          setIsSignedIn(true);
        } catch {
          await SecureStore.deleteItemAsync("access_token");
          await SecureStore.deleteItemAsync("refresh_token");
          setIsSignedIn(false);
        }
      } else {
        setIsSignedIn(true);
      }
    };
    checkAndRefreshToken();
  }, []);

  const signIn = () => setIsSignedIn(true);
  const signOut = () => setIsSignedIn(false);

  const logout = async () => {
    const refresh_token = await SecureStore.getItemAsync("refresh_token");
    if (refresh_token) {
      try {
        await fetch(`${API_AUTH_URL}/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token }),
        });
      } catch (e) {
        console.error("Error en logout:", e);
      } finally {
        await SecureStore.deleteItemAsync("access_token");
        await SecureStore.deleteItemAsync("refresh_token");
        clearUser();
        setIsSignedIn(false);
      }
    } else {
      await SecureStore.deleteItemAsync("access_token");
      await SecureStore.deleteItemAsync("refresh_token");
      clearUser();
      setIsSignedIn(false);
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
        setRecoveryEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
