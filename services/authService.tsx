import * as SecureStore from "expo-secure-store";
import fetchWithAuth from "@/utils/fetchWithAuth";
import { AuthInfo } from "@/types/user";

const AUTH_BASE = process.env.EXPO_PUBLIC_AUTH_SERVICE_URL + "/auth";

const AUTH_SERVICE_URL =
  process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export const authService = {
  // Token management
  async getAccessToken() {
    return await SecureStore.getItemAsync("access_token");
  },

  async getRefreshToken() {
    return await SecureStore.getItemAsync("refresh_token");
  },

  async setTokens(accessToken: string, refreshToken: string) {
    await SecureStore.setItemAsync("access_token", accessToken);
    await SecureStore.setItemAsync("refresh_token", refreshToken);
  },

  async clearTokens() {
    await SecureStore.deleteItemAsync("access_token");
    await SecureStore.deleteItemAsync("refresh_token");
  },

  async isAuthenticated() {
    const token = await this.getAccessToken();
    return !!token;
  },

  // Auth operations
  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const response = await fetch(`${AUTH_BASE}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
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
      await this.setTokens(data.access_token, data.refresh_token);
      return data;
    } catch (error) {
      if (error instanceof Error && error.message.includes("Failed to fetch")) {
        throw error;
      }
      throw error;
    }
  },

  async refreshToken(): Promise<LoginResponse> {
    console.log("🔄 refreshToken() called");

    const refreshToken = await this.getRefreshToken();
    console.log("🔑 Refresh token exists:", !!refreshToken);

    if (!refreshToken) {
      console.log("❌ No refresh token available");
      throw new Error("No refresh token available");
    }

    console.log("🌐 Making refresh request to:", `${AUTH_BASE}/refresh`);

    try {
      const response = await fetch(`${AUTH_BASE}/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      console.log("📡 Refresh response status:", response.status);

      if (!response.ok) {
        let errorMessage = "Failed to refresh token";
        try {
          const errorData = await response.json();
          errorMessage = errorData.detail || errorData.message || errorMessage;
          console.log("❌ Refresh error details:", errorData);
        } catch (parseError) {
          console.log("❌ Could not parse error response");
        }

        console.log("❌ Refresh failed with message:", errorMessage);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log("✅ Refresh response data keys:", Object.keys(data));

      await this.setTokens(data.access_token, data.refresh_token);
      console.log("🔄 Tokens refreshed successfully");
      return data;
    } catch (fetchError) {
      console.log("❌ Fetch error during refresh:", fetchError);
      throw fetchError;
    }
  },

  async logout() {
    try {
      const refreshToken = await this.getRefreshToken();
      if (refreshToken) {
        await fetch(`${AUTH_BASE}/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
      }
    } catch (error) {
      console.log("Error during logout:", error);
    } finally {
      await this.clearTokens();
    }
  },

  async getMe() :Promise<AuthInfo>{
    const authRes = await fetchWithAuth(
        `${AUTH_BASE}/me`
      );
    const authData = await authRes.json();
    return authData;
  },

  async googleLogin(code: string, codeVerifier: string) {
    const authRes = await fetchWithAuth(`https://auth-g6pphtgtva-uc.a.run.app/google/callback`, {//TODO: change to use the router
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authorization_code: code,code_verifier: codeVerifier }),
    });
    const authData = await authRes.json();
    return authData;
  },
};
