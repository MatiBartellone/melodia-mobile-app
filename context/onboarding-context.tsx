import React, { createContext, useContext, useState } from "react";
import * as SecureStore from "expo-secure-store";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";

type OnboardingData = {
  email: string;
  password: string;
  full_name: string;
  username: string;
  birthdate: string;
  gender: string;
  role: "listener" | "artist";
};

type OnboardingContextType = {
  data: OnboardingData;
  setData: (fields: Partial<OnboardingData>) => void;
  registerProfile: (customData: OnboardingData) => Promise<any>;
  resetData: () => void;
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(
  undefined
);

export function OnboardingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialState: OnboardingData = {
    email: "",
    password: "",
    username: "",
    birthdate: "",
    gender: "",
    role: "listener",
    full_name: "",
  };
  const [data, setDataState] = useState<OnboardingData>(initialState);

  const setData = (fields: Partial<OnboardingData>) => {
    setDataState((prev) => ({ ...prev, ...fields }));
  };

  const resetData = () => setDataState(initialState);

  const registerProfile = async (customData?: OnboardingData) => {
    try {
      const source = customData || data;
      const payload = {
        username: source.username,
        fullName: source.full_name,
        birthdate: source.birthdate,
        gender: source.gender,
      };
      console.log("Payload enviado a /users/profile:", payload);
      const accessToken = await SecureStore.getItemAsync("access_token");
      const response = await fetch(`${API_AUTH_URL}/users/profile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorMessage = "Error al completar el perfil";
        try {
          const errorData = await response.json();
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = `Error ${response.status}: ${response.statusText}`;
        }
        throw new Error(`${response.status}|${errorMessage}`);
      }

      createLikedPlaylist();

      const result = await response.json();
      return result;
    } catch (error) {
      throw error;
    }
  };

  const createLikedPlaylist = async () => {
    try {
      const accessToken = await SecureStore.getItemAsync("access_token");
      const response = await fetch(`${API_AUTH_URL}/liked-songs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        let errorMessage = "Error al crear la playlist de Me gusta";
        try {
          const errorData = await response.json();
          errorMessage = errorData.detail || errorData.message || errorMessage;
        } catch (e) {
          errorMessage = `Error ${response.status}: ${response.statusText}`;
        }
        throw new Error(`${response.status}|${errorMessage}`);
      }

      const result = await response.json();
      console.log("Playlist de Me gusta creada:", result);
      return result;
    } catch (error) {
      console.error("Error al crear la playlist de Me gusta:", error);
      throw error;
    }
  };

  return (
    <OnboardingContext.Provider
      value={{ data, setData, registerProfile, resetData }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx)
    throw new Error("useOnboarding debe usarse dentro de OnboardingProvider");
  return ctx;
}
