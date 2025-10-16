import React, { createContext, useContext, useState, useEffect } from "react";
import fetchWithAuth from "@/utils/fetchWithAuth";
import * as SecureStore from "expo-secure-store";
import { User } from "@/types/user";
import { setCurrentUserId } from '@/utils/currentUser';

type UserContextType = {
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User>>;
  refreshUser: () => Promise<void>;
  isNewUser: boolean;
  setIsNewUser: (isNew: boolean) => void;
  clearUser: () => void;
};

const defaultUser: User = {
  id: "",
  fullName: "",
  username: "",
  email: "",
  role: "",
  birthdate: "",
  gender: "",
  phone: "",
  address: "",
  profilePhoto: "",
  bio: "",
  photos: undefined,
  links: undefined,
  followingCount: 0,
  followersCount: 0,
  isFollowing: false,
};

const UserContext = createContext<UserContextType>({
  user: defaultUser,
  setUser: () => {},
  refreshUser: async () => {},
  isNewUser: false,
  setIsNewUser: () => {},
  clearUser: () => {},
});

export const useUser = () => useContext(UserContext);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(defaultUser);
  const [isNewUser, setIsNewUser] = useState(false);

  const refreshUser = async () => {
    try {
      const hasToken = await SecureStore.getItemAsync("access_token");
      if (!hasToken) {
        console.log("No token found, skipping user refresh");
        return;
      }
      // Obtener email desde AUTH
      const authRes = await fetchWithAuth(
        `${process.env.EXPO_PUBLIC_AUTH_SERVICE_URL}/auth/me`
      );
      const authData = await authRes.json();

      // Obtener datos de usuario desde USERS
      const usersRes = await fetchWithAuth(
        `${process.env.EXPO_PUBLIC_USERS_SERVICE_URL}/users/me`
      );
      const usersData = await usersRes.json();

      const userData: User = {
        id: usersData.id || usersData.userId || authData.sub || "",
        fullName: usersData.fullName || "-",
        username: usersData.username || "",
        email: authData.email || "",
        role: authData.role || "",
        birthdate: usersData.birthdate || "",
        gender: usersData.gender || "",
        phone: usersData.phoneNumber || "",
        address: usersData.address || "",
        profilePhoto: usersData.profilePhoto || "",
        bio: usersData.bio || "",
        followingCount: usersData.followingCount || 0,
        followersCount: usersData.followersCount || 0,
        isFollowing: usersData.isFollowing || false,
      };

      if (usersData.photos !== undefined) {
        userData.photos = usersData.photos;
      }
      if (usersData.links !== undefined) {
        userData.links = usersData.links;
      }

  setUser(userData);
  try { setCurrentUserId(userData.id || null); } catch (e) {}
    } catch (e) {
      setUser(defaultUser);
      throw e;
    }
  };

  const clearUser = () => {
    setUser(defaultUser);
    try { setCurrentUserId(null); } catch (e) {}
  };

  useEffect(() => {
    // Solo refrescar si no hay email (usuario vacío)
    if (!user.email) {
      refreshUser().catch((error) => {
        console.log("Error loading initial user data:", error);
        // No re-throw error para prevenir crashes en mount
      });
    }
  }, []);

  return (
    <UserContext.Provider
      value={{ user, setUser, refreshUser, isNewUser, setIsNewUser, clearUser }}
    >
      {children}
    </UserContext.Provider>
  );
}
