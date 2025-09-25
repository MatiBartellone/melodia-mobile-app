import * as SecureStore from "expo-secure-store";

const AUTH_SERVICE_URL = process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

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
      const response = await fetch(`${AUTH_SERVICE_URL}/login`, {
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
    const refreshToken = await this.getRefreshToken();
    if (!refreshToken) {
      throw new Error("No refresh token available");
    }

    const response = await fetch(`${AUTH_SERVICE_URL}/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!response.ok) {
      throw new Error("Failed to refresh token");
    }

    const data = await response.json();
    await this.setTokens(data.access_token, data.refresh_token);
    return data;
  },

  async logout() {
    try {
      const refreshToken = await this.getRefreshToken();
      if (refreshToken) {
        await fetch(`${AUTH_SERVICE_URL}/logout`, {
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
};