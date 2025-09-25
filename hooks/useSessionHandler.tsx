import { Alert } from "react-native";
import { router } from "expo-router";
import { authService } from "../services/authService";

let isShowingAlert = false;

export const useSessionHandler = () => {
  const handleSessionExpired = () => {
    if (!isShowingAlert) {
      isShowingAlert = true;
      
      Alert.alert(
        "Sesión expirada",
        "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.",
        [
          {
            text: "OK",
            onPress: async () => {
              isShowingAlert = false;
              await authService.clearTokens();
              router.replace("/(auth)/login");
            },
          },
        ]
      );
    }
  };

  return { handleSessionExpired };
};