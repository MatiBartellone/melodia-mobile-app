import React, { createContext, useContext, useState } from "react";

type OnboardingData = {
  email: string;
  password: string;
  full_name: string;
  username: string;
  artist_name?: string;
  birthdate: string;
  gender: string;
  role: "listener" | "artist";
};

type OnboardingContextType = {
  data: OnboardingData;
  setData: (fields: Partial<OnboardingData>) => void;
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [data, setDataState] = useState<OnboardingData>({
    email: "",
    password: "",
    username: "",
    birthdate: "",
    gender: "",
    artist_name: "",
    role: "listener",
    full_name: "",
  });

  const setData = (fields: Partial<OnboardingData>) => {
    setDataState((prev) => ({ ...prev, ...fields }));
  };

  return (
    <OnboardingContext.Provider value={{ data, setData }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error("useOnboarding debe usarse dentro de OnboardingProvider");
  return ctx;
}