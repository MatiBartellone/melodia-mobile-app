import React, { createContext, useContext, useState } from "react";

type User = {
  fullName: string;
  username: string;
  email: string;
  birthdate: string;
  gender: string;
  photo: string;
  phone: string;
  adress: string;
};

type UserContextType = {
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User>>;
};

const defaultUser: User = {
  fullName: "Jhon Doe",
  username: "jhon_doe",
  email: "jhondoe@gmail.com",
  birthdate: "",
  gender: "male",
  phone: "",
  adress: "",
  photo: "https://pm1.aminoapps.com/7838/fc2ca8f4eeeddd48b90e710621ebda8339ec10f1r1-564-564v2_hq.jpg",
};

const UserContext = createContext<UserContextType>({
  user: defaultUser,
  setUser: () => {},
});

export const useUser = () => useContext(UserContext);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(defaultUser);

  return (
    <UserContext.Provider value={{ user, setUser }}>
      {children}
    </UserContext.Provider>
  );
}