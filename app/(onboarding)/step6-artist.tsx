import React, { useState } from "react";
import { useRouter } from "expo-router";
import OnboardingLayout from "../../components/OnboardingScreenLayout";
import { useOnboarding } from "@/context/onboarding-context";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import AppText from "@/components/AppText";
import InputContainer from "@/components/InputContainer";
import { COLORS } from "@/constants/colors";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export default function OnboardingStep6Listener() {
  const router = useRouter();
  const { data, setData, registerProfile } = useOnboarding();

  // Estados para los campos
  const [fullName, setFullName] = useState("");
  const [artistName, setArtistName] = useState("");
  const [isArtistNameAvailable, setIsArtistNameAvailable] = useState(true); // Simulación
  const [artistNameError, setArtistNameError] = useState("");

  const [option1, setOption1] = useState(false);
  const [option2, setOption2] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Validaciones
  function isValidName(name: string) {
    return (
      /^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(name.trim()) && name.trim().length > 0
    );
  }
  function isValidArtistName(name: string) {
    // Puedes ajustar la validación si quieres permitir otros caracteres
    return /^[a-zA-Z0-9_ ]{3,20}$/.test(name.trim());
  }

  const isFullNameValid = isValidName(fullName);

  // El nombre artístico es opcional: si está vacío, es válido
  // Si no está vacío, debe ser válido y estar disponible
  const isArtistNameValid =
    artistName.trim().length === 0 ||
    (isValidArtistName(artistName) &&
      isArtistNameAvailable &&
      !artistNameError);

  // El form es válido si el nombre completo es válido y el nombre artístico es válido (o vacío)
  const isFormValid = isFullNameValid && isArtistNameValid;

  const handleCreateAccount = async () => {
    setError(null);
    setLoading(true);
    const payload = {
      ...data,
      full_name: fullName,
      username: artistName,
    };
    try {
      await registerProfile(payload);
      router.push("/(onboarding)/step7-listener");
    } catch (e) {
      if (e instanceof Error) {
        const [, message] = e.message.split("|");
        setError(message || "Error inesperado");
        console.log("Error registering profile:", e.message);
      } else {
        setError("Error inesperado");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <OnboardingLayout
      step={6}
      showCreateAccountBtn
      onCreateAccount={handleCreateAccount}
      createAccountBtnDisabled={!isFormValid}
    >
      <InputContainer
        label="¿Cómo te llamas?"
        helperText="Descuida, este nombre no será compartido."
        keyboardType="default"
        validationType="name"
        value={fullName}
        onChangeText={setFullName}
        hideNextBtn
        onNext={(value) => setData({ full_name: value })}
      />
      <InputContainer
        label="¿Cuál será tu nombre artístico?"
        helperText="Con este nombre te conocerán en Melodía. Puedes omitirlo y completarlo más adelante."
        keyboardType="default"
        validationType="username"
        value={artistName}
        onChangeText={setArtistName}
        isUsernameAvailable={isArtistNameAvailable}
        usernameError={artistNameError}
        hideNextBtn
        onNext={(value) => setData({ username: value })}
        error={artistNameError}
      />

      {/* Línea divisoria */}
      <View style={styles.divider} />

      {/* Texto de términos */}
      <AppText style={styles.termsText}>
        Al seleccionar Crear Cuenta, aceptas los Términos de Uso de Melodía.
      </AppText>

      {/* Primer container de términos */}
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

      {/* Segundo container con opciones */}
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
