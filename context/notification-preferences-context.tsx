import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import usersService from "@/services/usersService";

type Prefs = Record<string, boolean>;

type Ctx = {
  preferences: Prefs;
  isLoading: boolean;
  isSaving: boolean;
  updatePreference: (key: string, value: boolean) => void;
  flush: () => Promise<void>;
};

const NotificationPreferencesContext = createContext<Ctx | undefined>(undefined);

export function NotificationPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<Prefs>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const preferencesRef = useRef<Prefs>({});
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPendingChanges = useRef<boolean>(false);
  const didInitRef = useRef<boolean>(false);

  const loadPreferences = async () => {
    setIsLoading(true);
    try {
      const data = await usersService.getNotificationPreferences();
      if (data) {
        preferencesRef.current = data;
        setPreferences(data);
      }
    } catch (e) {
      console.error("Error loading notification preferences:", e);
    } finally {
      setIsLoading(false);
      didInitRef.current = true;
    }
  };

  useEffect(() => {
    loadPreferences();
  }, []);

  const flush = async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (!hasPendingChanges.current) return;
    setIsSaving(true);
    try {
      await usersService.updateNotificationPreferences(preferencesRef.current);
      hasPendingChanges.current = false;
    } catch (e) {
      console.error("Error flushing notification preferences:", e);
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    return () => {
      // Ensure we try to persist pending changes when provider unmounts
      // Fire-and-forget; we can't await during unmount
      void flush();
    };
  }, []);

  const persistWithDebounce = () => {
    if (!didInitRef.current) return; // avoid before first load
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(async () => {
      if (!hasPendingChanges.current) return;
      setIsSaving(true);
      try {
        const ok = await usersService.updateNotificationPreferences(preferencesRef.current);
        if (ok) hasPendingChanges.current = false;
      } catch (e) {
        console.error("Error updating notification preferences:", e);
      } finally {
        setIsSaving(false);
      }
    }, 2000);
  };

  const updatePreference = (key: string, value: boolean) => {
    const next = { ...preferencesRef.current, [key]: value };
    preferencesRef.current = next;
    setPreferences(next);
    hasPendingChanges.current = true;
    persistWithDebounce();
  };

  const value: Ctx = {
    preferences,
    isLoading,
    isSaving,
    updatePreference,
    flush,
  };

  return (
    <NotificationPreferencesContext.Provider value={value}>
      {children}
    </NotificationPreferencesContext.Provider>
  );
}

export function useNotificationPreferences() {
  const ctx = useContext(NotificationPreferencesContext);
  if (!ctx) {
    throw new Error("useNotificationPreferences must be used within NotificationPreferencesProvider");
  }
  return ctx;
}
