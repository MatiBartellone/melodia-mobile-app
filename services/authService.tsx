import * as SecureStore from "expo-secure-store";
import fetchWithAuth from "@/utils/fetchWithAuth";
import { AuthInfo } from "@/types/user";

const AUTH_BASE = process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/auth";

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

  async register(email: string, password: string, country: string, role: string) {
    try {
      const res = await fetch(`${AUTH_BASE}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ email, password, country, role }),
      });

      if (!res.ok) {
        let errorMessage = "Error en el registro";
        try {
          const errorData = await res.json();
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = `Error ${res.status}: ${res.statusText}`;
        }

        throw new Error(`${res.status}|${errorMessage}`);
      }

      const data = await res.json();
      await this.setTokens(data.access_token, data.refresh_token);
      return data;
    } catch (error) {
      if (error instanceof Error && error.message.includes("Failed to fetch")) {
        throw error;
      }
      throw error;
    }
  },

  async googleRegister(email: string, country: string, role: string, accessToken: string, refreshToken: string) {
    try {
      const res = await fetch(`${AUTH_BASE}/google/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ email, country, role, accessToken, refreshToken }),
      });

      if (!res.ok) {
        let errorMessage = "Error en el registro con Google";
        try {
          const errorData = await res.json();
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = `Error ${res.status}: ${res.statusText}`;
        }

        throw new Error(`${res.status}|${errorMessage}`);
      }

      const data = await res.json();
      await this.setTokens(data.access_token, data.refresh_token);
      return data;
    } catch (error) {
      if (error instanceof Error && error.message.includes("Failed to fetch")) {
        throw error;
      }
      throw error;
    }
  },

  async googleLogin(email: string, accessToken: string, refreshToken: string) {
    try {
      const res = await fetch(`${AUTH_BASE}/google/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ email, accessToken, refreshToken }),
      });

      if (!res.ok) {
        const errorResponse = await res.json();
        throw new Error(errorResponse.detail || "Error en el login con Google");
      }

      const data = await res.json();
      await this.setTokens(data.access_token, data.refresh_token);
      return data;
    } catch (error) {
      console.log("Google login error:", error);
      throw error;
    }
  },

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

  async getMe(): Promise<AuthInfo> {
    const authRes = await fetchWithAuth(
      `${AUTH_BASE}/me`
    );
    const authData = await authRes.json();
    return authData;
  },

  async googleLinkStatus() {
    try {
      const res = await fetchWithAuth(`${AUTH_BASE}/google/linked`);
      const data = await res.json();
      return data.linked as boolean;
    } catch (error) {
      console.error("Error fetching Google link status:", error);
      throw error;
    }
  },

  async linkGoogle(email: string, accessToken: string, refreshToken: string) {
    console.log("Linking Google account for email:", email, accessToken, refreshToken);
    try {
      const auth_token = await this.getAccessToken();
      const payload = {
        "email": email,
        "accessToken": accessToken,
        "refreshToken": refreshToken
      }
      const res = await fetchWithAuth(`${AUTH_BASE}/google/link`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
          Authorization: `Bearer ${auth_token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errorResponse = await res.json();
        const errorMessage = errorResponse.detail || "Error al vincular la cuenta de Google";
        throw new Error(errorMessage);
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error("Error linking Google account:", error.message);
      } else {
        console.error("Unknown error linking Google account:", error);
      }
      throw error;
    }
  },

  async unlinkGoogle() {
    try {
      const res = await fetchWithAuth(`${AUTH_BASE}/google/unlink`, {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error("Error al desvincular la cuenta de Google");
      }
    } catch (error) {
      console.error("Error unlinking Google account:", error);
      throw error;
    }
  },

  async AddPassword(email: string, password: string) {
    try {
      const auth_token = await this.getAccessToken();
      const payload = {
        "email": email,
        "password": password
      }
      const res = await fetchWithAuth(`${AUTH_BASE}/add-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
          Authorization: `Bearer ${auth_token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorResponse = await res.json();
        const errorMessage = errorResponse.detail || "Error al agregar la contraseña";
        throw new Error(errorMessage);
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error("Error adding password:", error.message);
      } else {
        console.error("Unknown error adding password:", error);
      }
      throw error;
    }
  },

  async resetPassword(token: string, new_password: string) {
    try {
      const response = await fetch(`${AUTH_BASE}/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ token, new_password }),
      });

      if (!response.ok) {
        let errorMessage = "Error al restablecer la contraseña";
        try {
          const errorData = await response.json();
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = `Error ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      return await response.json();
    } catch (error) {
      if (error instanceof Error) {
        console.error("Error resetting password:", error.message);
      } else {
        console.error("Unknown error resetting password:", error);
      }
      throw error;
    }
  },
};
