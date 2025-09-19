import React, { createContext, useContext, useState, useEffect } from "react";
import fetchWithAuth from "@/utils/fetchWithAuth";

type User = {
  fullName: string;
  username: string;
  email: string;
  birthdate: string;
  gender: string;
  role: string,
  photo: string;
  phone: string;
  address: string;
};

type UserContextType = {
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User>>;
  refreshUser: () => Promise<void>;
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
});

export const useUser = () => useContext(UserContext);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(defaultUser);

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
        username: usersData.username || "unknown",
        email: authData.email || "",
        role: authData.role || "",
        birthdate: usersData.birthdate || "",
        gender: usersData.gender || "",
        phone: usersData.phoneNumber || "",
        address: usersData.address || "",
        photo: usersData.profilePhoto || "https://pm1.aminoapps.com/7838/fc2ca8f4eeeddd48b90e710621ebda8339ec10f1r1-564-564v2_hq.jpg",
      })
    } catch (e) {
      // Manejar error (puede ser logout, toast, etc.)
      setUser(defaultUser);
      throw new Error("Error al obtener los datos del usuario");
    }
  };

  // Llamar al cargar el provider
  useEffect(() => {
    refreshUser();
  }, []);

  return (
    <UserContext.Provider value={{ user, setUser, refreshUser }}>
      {children}
    </UserContext.Provider>
  );
}
