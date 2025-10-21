import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "./OnboardingScreenLayout";
import { useOnboarding } from "@/context/onboarding-context";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import AppText from "@/components/AppText";
import InputContainer from "@/components/InputContainer";
import { COLORS } from "@/constants/colors";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/context/auth-context";
import * as SecureStore from "expo-secure-store";
import {
  isValidUsernameArtist,
  isValidUsernameListener,
  isValidName
} from "@/utils/validation";
import { useUser } from "@/context/user-context";

const API_AUTH_URL =
  process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";

type Props = {
  role: "listener" | "artist";
  fullNameLabel: string;
  fullNameHelper: string;
  usernameLabel: string;
  usernameHelper: string;
  usernameIsOptional?: boolean;
};

export default function OnboardingStep6Base({
  role,
  fullNameLabel,
  fullNameHelper,
  usernameLabel,
  usernameHelper,
  usernameIsOptional = false,
}: Props) {
  const router = useRouter();
  const { data, setData, registerProfile, resetData } = useOnboarding();
  const { signIn } = useAuth();

  const [fullName, setFullName] = useState(data.full_name || "");
  const [username, setUsername] = useState("");
  const [option1, setOption1] = useState(false);
  const [option2, setOption2] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { setIsNewUser } = useUser();

  const isValidUsername =
    role === "artist" ? isValidUsernameArtist : isValidUsernameListener;

  const isFullNameValid = isValidName(fullName);
  const isUsernameValid = usernameIsOptional
    ? username.trim().length === 0 || isValidUsername(username)
    : isValidUsername(username);

  const isFormValid = isFullNameValid && isUsernameValid;

  const handleAuthRegister = async () => {
    setError(null);
    try {
      const response = await fetch(`${API_AUTH_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          country: "AR",
          role,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.detail || "Error al registrar usuario");
        return;
      }

      const { access_token, refresh_token } = await response.json();
      await SecureStore.setItemAsync("access_token", access_token);
      await SecureStore.setItemAsync("refresh_token", refresh_token);
      setData({ role });
    } catch (e) {
      setError("Error de red o inesperado");
    }
  };

  const handleCreateAccount = async () => {
    setError(null);
    setLoading(true);
    const payload = {
      ...data,
      full_name: fullName,
      username: username,
    };
    try {
      await registerProfile(payload);
      signIn();
      resetData();
      setIsNewUser(true);
      router.replace("/(tabs)");
    } catch (e) {
      if (e instanceof Error) {
        const [, message] = e.message.split("|");
        setError(message || "Error inesperado");
      } else {
        setError("Error inesperado");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterFlow = async () => {
    setError(null);
    setLoading(true);
    try {
      await handleAuthRegister();
      await handleCreateAccount();
    } finally {
      setLoading(false);
    }
  };

  return (
    <OnboardingLayout
      step={7}
      showCreateAccountBtn
      onCreateAccount={handleRegisterFlow}
      createAccountBtnDisabled={!isFormValid || loading}
    >
      <InputContainer
        label={fullNameLabel}
        helperText={fullNameHelper}
        keyboardType="default"
        validationType="name"
        value={fullName}
        onChangeText={setFullName}
        hideNextBtn
        onNext={(value) => setData({ full_name: value })}
      />
      <InputContainer
        label={usernameLabel}
        helperText={usernameHelper}
        keyboardType="default"
        validationType="username"
        value={username}
        onChangeText={setUsername}
        hideNextBtn
        onNext={(value) => setData({ username: value })}
        error={error || undefined}
        isValidUsername={isValidUsername}
      />

      <View style={styles.divider} />
      <AppText style={styles.termsText}>
        Al seleccionar Crear Cuenta, aceptas los Términos de Uso de Melodía.
      </AppText>
      <View style={styles.sectionContainer}>
        <AppText weight="bold" style={styles.sectionTitle}>
          Términos de uso
        </AppText>
        <AppText style={styles.sectionDescription}>
          Para obtener más información sobre la manera en que Melodia recopila,
          usa, comparte y protege tus datos personales, consulta la Política de
          Privacidad de Melodia.
        </AppText>
      </View>
      <View style={styles.sectionContainer}>
        <AppText weight="bold" style={styles.sectionTitle}>
          Política de privacidad
        </AppText>
        <View style={styles.optionRow}>
          <AppText style={styles.optionText}>
            Prefiero no recibir publicidad de Melodia.
          </AppText>
          <TouchableOpacity onPress={() => setOption1(!option1)}>
            <MaterialCommunityIcons
              name={option1 ? "circle-slice-8" : "circle-outline"}
              size={20}
              color="#d9d9d9a8"
            />
          </TouchableOpacity>
        </View>
        <View style={{ height: 10 }} />
        <View style={styles.optionRow}>
          <AppText style={styles.optionText}>
            Acepto compartir los datos de mi registro con los proveedores de
            contenido de Melodía para fines publicitarios.
          </AppText>
          <TouchableOpacity onPress={() => setOption2(!option2)}>
            <MaterialCommunityIcons
              name={option2 ? "circle-slice-8" : "circle-outline"}
              size={20}
              color="#d9d9d9a8"
            />
          </TouchableOpacity>
        </View>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  divider: {
    height: 0.5,
    backgroundColor: COLORS.textSecondary || "#ccc",
    width: "100%",
    alignSelf: "center",
  },
  termsText: {
    color: "#fff",
    fontSize: 10,
    marginTop: 15,
    marginBottom: 0,
  },
  sectionContainer: {
    width: "100%",
    marginTop: 15,
    alignItems: "flex-start",
  },
  sectionTitle: {
    color: "#33A7FF",
    fontSize: 11,
    marginBottom: 5,
  },
  sectionDescription: {
    color: "#fff",
    fontSize: 10,
    lineHeight: 14,
    marginBottom: 0,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  optionText: {
    color: "#fff",
    fontSize: 10,
    lineHeight: 14,
    flex: 1,
  },
});
