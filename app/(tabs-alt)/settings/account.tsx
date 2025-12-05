import React, { useEffect, useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import UserConfigField from "@/components/config-fields/UserConfigField";
import UserConfigDropdown from "@/components/config-fields/UserConfigDropdown";
import UserConfigDateField from "@/components/config-fields/UserConfigDateField";
import NextBtn from "@/components/buttons/NextBtn";
import Toast from "@/components/toasts/Toast";
import { useUser } from "@/context/user-context";
import fetchWithAuth from "@/utils/fetchWithAuth";
import EmailVerificationModal from "@/components/modals/EmailVerificationModal";
import { isValidEmail, isValidName, isValidPassword } from "@/utils/validation";
import { useFocusEffect } from "expo-router";
import PhoneInput from "@/components/config-fields/UserConfigPhoneField";
import { authService } from "@/services/authService";
import { REGIONS } from "@/constants/regions";
import { AntDesign } from "@expo/vector-icons";
import { useGoogleAuth } from "@/features/auth/hooks/useGoogleAuth";
import AddPasswordModal from "@/components/modals/AddPasswordModal";
import { HistoryIcon, AutoplayIcon } from '@/utils/icons';
import usersService from '@/services/usersService';
import CustomSwitch from "@/components/CustomSwitch";
const { width } = Dimensions.get("window");

function calculateAge(birthdate: string): number {
  const birth = new Date(birthdate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return age;
}

export default function AccountScreen() {
  const { user, refreshUser } = useUser();
  console.warn("Provider:", user.emailProvider);
  const { signInWithGoogle } = useGoogleAuth();
  const [form, setForm] = useState({
    fullName: user.fullName,
    birthdate: user.birthdate,
    gender: user.gender,
    email: user.email,
    phoneNumber: user.phoneNumber,
    address: user.address,
    country: user.country,
    password: "",
  });
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [canEditEmail, setCanEditEmail] = useState(false);
  const [emailChanged, setEmailChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [googleLinked, setGoogleLinked] = useState(false);
  const [showAddPasswordModal, setShowAddPasswordModal] = useState(false);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error" | "neutral";
  }>({
    visible: false,
    message: "",
    type: "success",
  });
  // Preferencia historial: primer bit (1 = guardar historial, 0 = pausado)
  const [historyPaused, setHistoryPaused] = useState(() => (user.preferences !== undefined ? (user.preferences & 1) === 0 : false));
  const [initialHistoryPaused, setInitialHistoryPaused] = useState(() => (user.preferences !== undefined ? (user.preferences & 1) === 0 : false));

  // Preferencia autoplay: bit 6 (64)
  const [autoplayEnabled, setAutoplayEnabled] = useState(() => (user.preferences !== undefined ? (user.preferences & 64) !== 0 : false));
  const [initialAutoplayEnabled, setInitialAutoplayEnabled] = useState(() => (user.preferences !== undefined ? (user.preferences & 64) !== 0 : false));

  const setPassword = (pwd: string) =>
    setForm(prev => ({ ...prev, password: pwd }));

  useFocusEffect(
    React.useCallback(() => {
      const fetchUserData = async () => {
        try {
          await refreshUser();
          setForm({
            fullName: user.fullName,
            birthdate: user.birthdate,
            gender: user.gender,
            email: user.email,
            phoneNumber: user.phoneNumber,
            address: user.address,
            country: user.country,
            password: "",
          });
          setHistoryPaused(user.preferences !== undefined ? (user.preferences & 1) === 0 : false);
          setInitialHistoryPaused(user.preferences !== undefined ? (user.preferences & 1) === 0 : false);
          setAutoplayEnabled(user.preferences !== undefined ? (user.preferences & 64) !== 0 : false);
          setInitialAutoplayEnabled(user.preferences !== undefined ? (user.preferences & 64) !== 0 : false);
        } catch (error) {
          // console.error("Error refreshing user data:", error);
        }
      };

      fetchUserData();
    }, [
      user.fullName,
      user.birthdate,
      user.gender,
      user.email,
      user.phoneNumber,
      user.address,
      user.country,
      user.preferences,
    ])
  );

  useFocusEffect(
    React.useCallback(() => {
      const checkGoogleLinkStatus = async () => {
        try {
          const status = await authService.googleLinkStatus();
          setGoogleLinked(status);
        } catch (error) {
          console.error("Error checking Google link status:", error);
        }
      };

      checkGoogleLinkStatus();
    }, [])
  );

  function validateForm(form: any): string[] {
    const errors: string[] = [];

    if (!form.fullName || !form.fullName.trim()) {
      errors.push("El nombre completo es obligatorio");
    } else if (!isValidName(form.fullName)) {
      errors.push("El nombre completo solo puede contener letras y espacios");
    }

    if (!form.email || !form.email.trim()) {
      errors.push("El email es obligatorio");
    } else if (!isValidEmail(form.email)) {
      errors.push("El formato del email no es válido");
    }

    if (user.emailProvider !== 'local' && emailChanged) {
      if (form.password.trim() === "") {
        setShowAddPasswordModal(true);
        errors.push("Debes agregar una contraseña");
      } else if (!isValidPassword(form.password)) {
        errors.push(`La contraseña "${form.password}" es inválida.`);
      }
    }

    if (!form.birthdate) {
      errors.push("La fecha de nacimiento es obligatoria");
    } else {
      const age = calculateAge(form.birthdate);
      if (age < 16) {
        errors.push("Debes tener al menos 16 años");
      }
    }

    if (!form.gender) {
      errors.push("El género es obligatorio");
    }

    return errors;
  }

  const showToast = (
    message: string,
    type: "success" | "error" | "neutral"
  ) => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ ...toast, visible: false }), 2500);
  };

  async function updateUserProfile(form: any) {
    const API_USERS_URL =
      process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/users" || "http://localhost:8002";
    const payload = {
      fullName: form.fullName,
      birthdate: form.birthdate,
      gender: form.gender,
      phoneNumber: form.phoneNumber,
      address: form.address,
    };

    const response = await fetchWithAuth(`${API_USERS_URL}/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Error al actualizar el perfil");
    }

    return await response.json();
  }

  async function updatePassword(password: string, email: string) {
    try {
      await authService.AddPassword(email, password);
    } catch (error: any) {
      showToast(error.message || "Error al actualizar la contraseña", "error");
    }
  }

  const handleSave = async () => {
    try {
      const validationErrors = validateForm(form);
      if (validationErrors.length > 0) {
        showToast(validationErrors[0], "error");
        return;
      }

      setIsSaving(true);
      // Si cambió la preferencia de historial, actualizarla
      if (historyPaused !== initialHistoryPaused) {
        // Bitmask: primer bit 1 = guardar historial, 0 = pausado
        let newPreferences = user.preferences ?? 1;
        if (historyPaused) {
          // Pausar historial: poner bit 0 en 0
          newPreferences = newPreferences & ~1;
        } else {
          // Guardar historial: poner bit 0 en 1
          newPreferences = newPreferences | 1;
        }
        await usersService.patchUserPreferenceHistory();
        setInitialHistoryPaused(historyPaused);
      }

      if (autoplayEnabled !== initialAutoplayEnabled) {
        await usersService.patchUserPreferenceAutoplay();
        setInitialAutoplayEnabled(autoplayEnabled);
      }

      if (form.email !== user.email) {
        await updateUserEmail(form.email);
      }

      await updateUserProfile(form);
      if (form.password.trim() !== "") {
        await updatePassword(form.password, form.email);
      }

      await refreshUser();
      showToast("Perfil actualizado exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al actualizar la información", "error");
    } finally {
      setIsSaving(false);
    }
  };

  async function updateUserEmail(newEmail: string) {
    const API_AUTH_URL =
      process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/auth" || "http://localhost:8001";
    let payload = { email: newEmail };
    if (form.password.trim() !== "") {
      Object.assign(payload, { password: form.password });
    }
    const response = await fetchWithAuth(`${API_AUTH_URL}/me/email`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Error al actualizar el email");
    }

    const data = await response.json();
    if (data.access_token && data.refresh_token) {
      await authService.setTokens(data.access_token, data.refresh_token);
    }
  }

  const handleCancel = () => {
    setForm({
      fullName: user.fullName,
      birthdate: user.birthdate,
      gender: user.gender,
      email: user.email,
      phoneNumber: user.phoneNumber,
      address: user.address,
      country: user.country,
      password: "",
    });
    setHistoryPaused(user.preferences !== undefined ? (user.preferences & 1) === 0 : false);
    setInitialHistoryPaused(user.preferences !== undefined ? (user.preferences & 1) === 0 : false);
    setAutoplayEnabled(user.preferences !== undefined ? (user.preferences & 64) !== 0 : false);
    setInitialAutoplayEnabled(user.preferences !== undefined ? (user.preferences & 64) !== 0 : false);
    showToast("Cambios descartados", "neutral");
  };

  const handleRequestEmailVerification = async () => {
    if (user.email === null) {
      // para otros federados
      setCanEditEmail(true);
      return;
    }
    setShowEmailModal(true);
    try {
      const API_AUTH_URL =
        process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/auth" || "http://localhost:8001";
      const response = await fetch(
        `${API_AUTH_URL}/request-email-verification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: user.email }),
        }
      );
      if (!response.ok) throw new Error("No se pudo enviar el código.");
    } catch (e: any) {
      showToast(e.message || "Error al solicitar código", "error");
    }
  };

  const handleVerifyEmailCode = async (code: string) => {
    setVerifying(true);
    try {
      const API_AUTH_URL =
        process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/auth" || "http://localhost:8001";
      console.log(code);
      const response = await fetch(`${API_AUTH_URL}/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: user.email, code: code }),
      });
      if (!response.ok) throw new Error("Código incorrecto o expirado.");
      setShowEmailModal(false);
      setCanEditEmail(true);
      showToast("Ya podés editar tu email.", "success");
    } catch (e: any) {
      showToast(e.message || "Error al verificar código", "error");
    } finally {
      setVerifying(false);
    }
  };

  const handleGoogleLink = async () => {
    if (googleLinked && user.emailProvider !== 'local') {
      showToast("No podés desvincular Google porque es tu única cuenta.", "neutral");
      return;
    }

    try {
      if (googleLinked) {
        await authService.unlinkGoogle();
        setGoogleLinked(false);
        showToast("Cuenta de Google desvinculada", "success");
      } else {
        const googleExchangeRes = await signInWithGoogle();
        if (!googleExchangeRes) {
          showToast("Error al iniciar sesión con Google", "error");
          return;
        }

        const { userInfo, tokens } = googleExchangeRes;
        await authService.linkGoogle(userInfo.email, tokens.accessToken, tokens.refreshToken);
        setGoogleLinked(true);
        showToast("Cuenta de Google vinculada", "success");
      }
    } catch (error) {
      showToast("Error al actualizar el estado de Google", "error");
    }
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Cuenta" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={{
            alignItems: "flex-start",
            paddingBottom: 30,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerSection}>
            <AppText weight="bold" style={styles.mainTitle}>
              Editar información personal
            </AppText>
            <AppText style={styles.disclaimerText}>
              La información que modifiques aquí es privada y solo será
              utilizada por nosotros para mejorar tu experiencia. No será
              visible para otros usuarios.
            </AppText>
          </View>

          <View style={styles.titleContainer}>
            <AppText weight="bold" style={styles.title}>
              Datos personales
            </AppText>
            <View style={styles.divider} />
          </View>

          <UserConfigField
            label="Nombre completo"
            value={form.fullName}
            onChange={(nuevoValor) => {
              setForm({ ...form, fullName: nuevoValor });
            }}
          />

          <UserConfigDateField
            label="Fecha de nacimiento"
            value={form.birthdate}
            onChange={(nuevoValor) => {
              setForm({ ...form, birthdate: nuevoValor });
            }}
          />

          <UserConfigDropdown
            label="Género"
            value={form.gender}
            options={[
              { label: "Masculino", value: "male" },
              { label: "Femenino", value: "female" },
              { label: "No binario", value: "non_binary" },
              { label: "Prefiero no decirlo", value: "prefer_not_to_say" },
              { label: "Otro", value: "other" },
            ]}
            onChange={(nuevoValor) => {
              setForm({ ...form, gender: nuevoValor });
            }}
          />

          <View style={styles.titleContainer}>
            <AppText weight="bold" style={styles.title}>
              Información de contacto
            </AppText>
            <View style={styles.divider} />
          </View>

          <UserConfigField
            label="Email"
            value={form.email}
            onChange={(nuevoValor) => {
              setForm({ ...form, email: nuevoValor });
              setEmailChanged(true);
            }}
            onEditPress={
              canEditEmail ? undefined : handleRequestEmailVerification
            }
          />

          <PhoneInput
            label="Teléfono"
            value={form.phoneNumber}
            onChange={(formattedPhone, rawPhone) => {
              setForm({ ...form, phoneNumber: formattedPhone });
            }}
          />
          <UserConfigField
            label="Dirección"
            value={form.address}
            onChange={(nuevoValor) => {
              setForm({ ...form, address: nuevoValor });
            }}
          />
          <UserConfigDropdown
            label="Región"
            value={form.country}
            options={REGIONS.map(r => ({ label: r.name, value: r.code }))}
            onChange={(nuevoValor) => {
              setForm({ ...form, country: nuevoValor });
            }}
            disabled={true}
            style={{ opacity: 0.5 }}
          />
          <AppText
            style={{
              color: COLORS.textSecondary,
              fontSize: 12,
              marginTop: -20,
              marginBottom: 20,
            }}
          >
            Solo el equipo de Melodía puede modificar tu región.
          </AppText>

          <View style={styles.titleContainer}>
            <AppText weight="bold" style={styles.title}>
              Cuentas de terceros
            </AppText>
            <View style={styles.divider} />
          </View>

          <View style={styles.providersContainer}>
            <View style={styles.providerRow}>
              <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
                <AntDesign name="google" size={24} color="#fff" />
                <AppText style={styles.providerName}>Google</AppText>
              </View>
              <CustomSwitch
                value={googleLinked}
                onValueChange={handleGoogleLink}
              />
            </View>
          </View>

          <View style={styles.titleContainer}>
            <AppText weight="bold" style={styles.title}>
              Preferencias
            </AppText>
            <View style={styles.divider} />
          </View>

          {/* Opción de pausar historial */}
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceContent}>
              <HistoryIcon size={22} />
              <AppText style={styles.preferenceLabel}>
                Historial de reproducción
              </AppText>
            </View>
            <CustomSwitch
              value={!historyPaused}
              onValueChange={(value) => setHistoryPaused(!value)}
            />
          </View>

          {/* Opción de Autoplay */}
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceContent}>
              <AutoplayIcon size={22} />
              <AppText style={styles.preferenceLabel}>
                Autoplay
              </AppText>
            </View>
            <CustomSwitch
              value={autoplayEnabled}
              onValueChange={(value) => setAutoplayEnabled(value)}
            />
          </View>

          <View style={styles.buttonsContainer}>
            <NextBtn
              onPress={handleSave}
              style={[{ width: 250 }, isSaving && styles.savingButton]}
              disabled={isSaving}
            >
              {isSaving ? (
                <View style={styles.savingContent}>
                  <ActivityIndicator
                    size="small"
                    color={COLORS.background}
                    style={styles.savingIndicator}
                  />
                  <AppText style={styles.savingText}>Guardando...</AppText>
                </View>
              ) : (
                `Guardar cambios`
              )}
            </NextBtn>
            <NextBtn
              onPress={handleCancel}
              style={[
                styles.cancelButton,
                isSaving && styles.disabledCancelButton,
              ]}
              disabled={isSaving}
            >
              <AppText
                style={{
                  color: isSaving ? COLORS.textSecondary : "#fff",
                }}
              >
                Cancelar
              </AppText>
            </NextBtn>
          </View>
          <View style={{ height: 60 }}></View>
        </ScrollView>
      </KeyboardAvoidingView>

      <EmailVerificationModal
        visible={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        title="Buscá el código que te enviamos"
        description={`Para poder hacer cambios en tu cuenta, primero tenés que ingresar el código que te enviamos a ${user.email}.`}
        onVerify={handleVerifyEmailCode}
        isLoading={verifying}
      />

      <AddPasswordModal
        visible={showAddPasswordModal}
        onClose={() => setShowAddPasswordModal(false)}
        title="Antes de guardar los cambios..."
        description={`Para poder vincular el email ${form.email}, debes agregar una contraseña.`}
        setValidatedPassword={setPassword}
      />

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
  },
  content: {
    width: "90%",
    marginTop: 20,
  },
  titleContainer: {
    width: "100%",
    marginTop: 20,
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.textSecondary,
    opacity: 0.3,
    width: "100%",
  },
  buttonsContainer: {
    width: "100%",
    marginBottom: 16,
    marginTop: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: {
    width: 250,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    marginTop: 15,
  },
  savingButton: {
    backgroundColor: COLORS.textPrimary,
    opacity: 0.8,
  },
  savingContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  savingIndicator: {
    marginRight: 8,
  },
  savingText: {
    fontSize: 18,
    fontWeight: "600",
    fontFamily: "CircularStd-Medium",
  },
  disabledCancelButton: {
    opacity: 0.5,
  },
  headerSection: {
    width: "100%",
    marginBottom: 24,
  },
  mainTitle: {
    fontSize: 26,
    color: COLORS.textPrimary,
    paddingVertical: 8,
  },
  disclaimerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  providerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  providersContainer: {
    width: width * 0.9,
    alignSelf: "center",
    marginBottom: 24,
  },
  providerName: {
    fontSize: 16,
    marginLeft: 12,
    color: COLORS.textPrimary,
    textAlignVertical: "center",
  },
  actionButton: {
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
    marginLeft: 10,
  },
  activeButton: {
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
    marginLeft: 10,
    backgroundColor: '#7b48d2ff',
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 14,
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  preferenceContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  preferenceLabel: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 12,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkLabel: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 8,
  },
});
const disabledStyles = StyleSheet.create({
  actionButtonDisabled: {
    ...styles.actionButton,
    backgroundColor: '#7b48d2ff',
    opacity: 0.5,
  },
});
