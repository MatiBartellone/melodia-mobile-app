import React, { createContext, useContext, useState, useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import { setCurrentUserId } from '@/utils/currentUser';
import { authService } from "@/services/authService";
import { usersService } from "@/services/usersService";
import { AuthInfo, User, PublicUser } from "@/types/user";

type UserContextType = {
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User>>;
  refreshUser: () => Promise<void>;
  isNewUser: boolean;
  setIsNewUser: (isNew: boolean) => void;
  clearUser: () => void;
  friends: PublicUser[];
  loadingFriends: boolean;
  refreshFriends: () => Promise<void>;
};

const defaultUser: User = {
  id: "",
  fullName: "",
  username: "",
  email: "",
  emailProvider: "",
  role: "",
  birthdate: "",
  gender: "",
  phoneNumber: "",
  address: "",
  profilePhoto: "",
  bio: "",
  photos: undefined,
  links: undefined,
  country: "",
  followingCount: 0,
  followersCount: 0,
  isFollowing: false,
  preferences: 1,
};

const UserContext = createContext<UserContextType>({
  user: defaultUser,
  setUser: () => {},
  refreshUser: async () => {},
  isNewUser: false,
  setIsNewUser: () => {},
  clearUser: () => {},
  friends: [],
  loadingFriends: false,
  refreshFriends: async () => {},
});

export const useUser = () => useContext(UserContext);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(defaultUser);
  const [isNewUser, setIsNewUser] = useState(false);
  const [friends, setFriends] = useState<PublicUser[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  const refreshFriends = async () => {
    if (!user?.id) {
      setFriends([]);
      return;
    }
    setLoadingFriends(true);
    try {
      const data = await usersService.getFriends(user.id);
      setFriends(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn("Error loading friends:", e);
      setFriends([]);
    } finally {
      setLoadingFriends(false);
    }
  };

  const refreshUser = async () => {
    try {
      const hasToken = await SecureStore.getItemAsync("access_token");
      if (!hasToken) {
        console.log("No token found, skipping user refresh");
        return;
      }
      // Obtener email desde AUTH
      const authData: AuthInfo = await authService.getMe();

      // Obtener datos de usuario desde USERS
      const usersData : User = await usersService.getMyProfile();

      const userData: User = {
        id: usersData.id || "",
        fullName: usersData.fullName || "-",
        username: usersData.username || "",
        email: authData.email || "",
        emailProvider: authData.emailProvider || "",
        role: authData.role || "",
        country: authData.country || "",
        birthdate: usersData.birthdate || "",
        gender: usersData.gender || "",
        phoneNumber: usersData.phoneNumber || "",
        address: usersData.address || "",
        profilePhoto: usersData.profilePhoto || "",
        bio: usersData.bio || "",
        followingCount: usersData.followingCount || 0,
        followersCount: usersData.followersCount || 0,
        isFollowing: usersData.isFollowing || false,
        preferences: usersData.preferences,
      };

      if (usersData.photos !== undefined) {
        userData.photos = usersData.photos;
      }
      if (usersData.links !== undefined) {
        userData.links = usersData.links;
      }

  setUser(userData);
  try { setCurrentUserId(userData.id || null); } catch (e) {}
  
  // Recargar amigos cuando el usuario cambia
  refreshFriends();
    } catch (e) {
      setUser(defaultUser);
      throw e;
    }
  };

  const clearUser = () => {
    setUser(defaultUser);
    setFriends([]);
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
      value={{ user, setUser, refreshUser, isNewUser, setIsNewUser, clearUser, friends, loadingFriends, refreshFriends }}
    >
      {children}
    </UserContext.Provider>
  );
}
