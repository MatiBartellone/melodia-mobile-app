import React, { createContext, useContext, useState, useEffect } from "react";
import fetchWithAuth from "@/utils/fetchWithAuth";

type User = {
  fullName: string;
  username: string;
  email: string;
  birthdate: string;
  gender: string;
  role: string;
  photo: string;
  phone: string;
  address: string;
};

type UserContextType = {
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User>>;
  refreshUser: () => Promise<void>;
  isNewUser: boolean;
  setIsNewUser: (isNew: boolean) => void;
  clearUser: () => void;
};

const defaultUser: User = {
  fullName: "",
  username: "",
  email: "",
  role: "",
  birthdate: "",
  gender: "",
  phone: "",
  address: "",
  photo: "",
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
      // Obtener email desde AUTH
      const authRes = await fetchWithAuth(
        `${process.env.EXPO_PUBLIC_AUTH_SERVICE_URL}/me`
      );
      const authData = await authRes.json();

      // Obtener datos de usuario desde USERS
      const usersRes = await fetchWithAuth(
        `${process.env.EXPO_PUBLIC_USERS_SERVICE_URL}/users/me`
      );
      const usersData = await usersRes.json();

      setUser({
        fullName: usersData.fullName || "-",
        username: usersData.username || "",
        email: authData.email || "",
        role: authData.role || "",
        birthdate: usersData.birthdate || "",
        gender: usersData.gender || "",
        phone: usersData.phoneNumber || "",
        address: usersData.address || "",
        photo:
          usersData.profilePhoto || "",
      });
    } catch (e) {
      setUser(defaultUser);
      throw e;
    }
  };

  const clearUser = () => {
    setUser(defaultUser);
  };

  useEffect(() => {
    refreshUser();
  }, []);

  return (
    <UserContext.Provider
      value={{ user, setUser, refreshUser, isNewUser, setIsNewUser, clearUser}}
    >
      {children}
    </UserContext.Provider>
  );
}
