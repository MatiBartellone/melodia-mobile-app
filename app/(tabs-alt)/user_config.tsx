import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import UserConfigField from "@/components/UserConfigField";
import { Feather } from "@expo/vector-icons";
import UserConfigDropdown from "@/components/UserConfigDropdown";
import { useUser } from "@/context/user-context";
import UserConfigDateField from "@/components/UserConfigDateField";
import { KeyboardAvoidingView, Platform } from "react-native";
import NextBtn from "@/components/buttons/NextBtn";
import Toast from "@/components/Toast";
import fetchWithAuth from "@/utils/fetchWithAuth";
import * as SecureStore from "expo-secure-store";
import * as ImagePicker from "expo-image-picker";
import EmailVerificationModal from "@/components/modals/EmailVerificationModal";
import { isValidName, isValidEmail } from "@/utils/validation";
import { useFocusEffect } from "expo-router";

const PROFILE_SIZE = 135;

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

function validateForm(form: any): string[] {
  const errors: string[] = [];

  if (!form.fullName || !form.fullName.trim()) {
    errors.push("El nombre completo es obligatorio");
  } else if (!isValidName(form.fullName)) {
    errors.push("El nombre completo solo puede contener letras y espacios");
  }

  if (!form.username || !form.username.trim()) {
    errors.push("El nombre de usuario es obligatorio");
  }

  if (!form.email || !form.email.trim()) {
    errors.push("El email es obligatorio");
  } else if (!isValidEmail(form.email)) {
    errors.push("El formato del email no es válido");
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

export default function UserConfigScreen() {
  const { user, setUser, refreshUser } = useUser();
  const [form, setForm] = useState(user);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [verificationCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [canEditEmail, setCanEditEmail] = useState(false);
  
  // Estados para manejar la foto temporalmente
  const [tempPhoto, setTempPhoto] = useState<string | null>(null); // Foto seleccionada pero no guardada
  const [photoToUpload, setPhotoToUpload] = useState<any>(null); // Datos de la imagen para subir
  
  useFocusEffect(
    React.useCallback(() => {
      const fetchUserData = async () => {
        try {
          await refreshUser();
          // Resetear estados temporales cuando se refresca
          setTempPhoto(null);
          setPhotoToUpload(null);
          setForm(user); // Actualizar form con los datos más recientes
        } catch (error) {
          // console.error("Error refreshing user data:", error);
        }
      };

      fetchUserData();
    }, [])
  );

  const handleRequestEmailVerification = async () => {
    setShowEmailModal(true);
    try {
      const API_AUTH_URL =
        process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";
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

  const handleVerifyEmailCode = async () => {
    setVerifying(true);
    try {
      const API_AUTH_URL =
        process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";
      const response = await fetch(`${API_AUTH_URL}/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: user.email, code: verificationCode }),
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

  const initial = user.fullName ? user.fullName[0].toUpperCase() : "?";
  const usernameLabel =
    user.role === "artist" ? "Nombre artístico" : "Nombre de usuario";

  async function updateUserProfile(form: any, accessToken: string) {
    const API_USERS_URL =
      process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
    const payload = {
      username: form.username,
      fullName: form.fullName,
      birthdate: form.birthdate,
      gender: form.gender,
      phoneNumber: form.phone,
      address: form.address,
    };

    const response = await fetchWithAuth(`${API_USERS_URL}/users/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Error al actualizar el perfil");
    }

    return await response.json();
  }

  async function updateUserEmail(newEmail: string, accessToken: string) {
    const API_AUTH_URL =
      process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";
    const response = await fetchWithAuth(`${API_AUTH_URL}/me/email`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ email: newEmail }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Error al actualizar el email");
    }

    return await response.json();
  }

  // Función para subir la foto al servidor
  async function uploadPhoto(imageData: any, accessToken: string) {
    const API_USERS_URL =
      process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
    
    const formData = new FormData();
    formData.append("file", {
      uri: imageData.uri,
      name: "profile.jpg",
      type: "image/jpeg",
    } as any);

    const response = await fetchWithAuth(`${API_USERS_URL}/users/photo-profile`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Error al subir la foto");
    }

    return await response.json();
  }

  // Función modificada para solo seleccionar la foto, no subirla
  async function handleEditPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: false,
    });

    if (result.canceled) return;

    const image = result.assets[0];
    
    // Guardar la foto temporalmente (solo para mostrar en la UI)
    setTempPhoto(image.uri);
    setPhotoToUpload(image);    
  }

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error" | "neutral";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  const showToast = (
    message: string,
    type: "success" | "error" | "neutral"
  ) => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ ...toast, visible: false }), 2500);
  };

  const handleSave = async () => {
    try {
      // Validar formulario antes de enviar
      const validationErrors = validateForm(form);
      if (validationErrors.length > 0) {
        showToast(validationErrors[0], "error");
        return;
      }

      const accessToken = await SecureStore.getItemAsync("access_token");
      if (!accessToken) throw new Error("No hay token de acceso");

      // 1. Actualizar email si cambió
      if (form.email !== user.email) {
        await updateUserEmail(form.email, accessToken);
      }

      // 2. Actualizar perfil
      await updateUserProfile(form, accessToken);

      // 3. Subir foto si hay una nueva seleccionada
      if (photoToUpload) {
        await uploadPhoto(photoToUpload, accessToken);
        // Limpiar estados temporales después de subir exitosamente
        setTempPhoto(null);
        setPhotoToUpload(null);
      }

      // 4. Refrescar datos del usuario
      await refreshUser();
      
      showToast("Perfil actualizado exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al actualizar el perfil", "error");
    }
  };

  const handleCancel = () => {
    // Revertir todos los cambios al estado original
    setForm(user);
    setTempPhoto(null); // Limpiar foto temporal
    setPhotoToUpload(null); // Limpiar datos de foto para subir
    showToast("Cambios descartados", "neutral");
  };

  // Determinar qué foto mostrar: temporal, del usuario actual, o avatar
  const getCurrentPhotoUri = () => {
    if (tempPhoto) return tempPhoto; // Foto seleccionada pero no guardada
    if (user.photo) return user.photo; // Foto actual del usuario
    return null; // No hay foto, mostrar avatar
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Editar perfil" backTo="/(tabs-alt)/user_profile" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={{
            alignItems: "flex-start",
            paddingBottom: 0,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileContainer}>
            {getCurrentPhotoUri() && typeof getCurrentPhotoUri() === "string" ? (
              <Image
                source={{ uri: getCurrentPhotoUri() as string }}
                style={styles.profileImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.profileAvatar}>
                <AppText weight="bold" style={styles.avatarText}>
                  {initial}
                </AppText>
              </View>
            )}
            <TouchableOpacity
              style={styles.editPhotoBtn}
              onPress={handleEditPhoto}
            >
              <Feather
                name="edit-2"
                size={16}
                color={COLORS.textPrimary}
                style={{ marginRight: 6 }}
              />
              <AppText style={styles.editPhotoBtnText}>Editar</AppText>
            </TouchableOpacity>
          </View>
          
          {/* Resto del componente sin cambios */}
          <AppText weight="bold" style={styles.title}>
            Información básica
          </AppText>
          <UserConfigField
            label="Nombre completo"
            value={form.fullName}
            onChange={(nuevoValor) => {
              setForm({ ...form, fullName: nuevoValor });
            }}
          />
          <UserConfigField
            label={usernameLabel}
            value={form.username}
            onChange={(nuevoValor) => {
              setForm({ ...form, username: nuevoValor });
            }}
          />
          <UserConfigField
            label="Email"
            value={form.email}
            onChange={(nuevoValor) => {
              setForm({ ...form, email: nuevoValor });
            }}
            onEditPress={
              canEditEmail ? undefined : handleRequestEmailVerification
            }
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
          <AppText weight="bold" style={styles.title}>
            Información de contacto
          </AppText>
          <UserConfigField
            label="Teléfono"
            value={form.phone}
            onChange={(nuevoValor) => {
              setForm({ ...form, phone: nuevoValor });
            }}
          />
          <UserConfigField
            label="Dirección"
            value={form.address}
            onChange={(nuevoValor) => {
              setForm({ ...form, address: nuevoValor });
            }}
          />
          <View
            style={{
              width: "100%",
              marginBottom: 16,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <NextBtn onPress={handleSave} style={{ width: 250 }}>
              Guardar cambios
            </NextBtn>
            <NextBtn
              onPress={handleCancel}
              style={{
                width: 250,
                backgroundColor: "rgba(255,255,255,0.05)",
                borderWidth: 1,
                borderColor: COLORS.textSecondary,
                marginTop: 15,
              }}
            >
              <AppText style={{ color: "#fff" }}>Cancelar</AppText>
            </NextBtn>
          </View>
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
    backgroundColor: "#0B0B0B",
    alignItems: "center",
  },
  content: {
    width: "90%",
  },
  profileContainer: {
    alignSelf: "center",
    marginTop: 32,
    marginBottom: 24,
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    justifyContent: "center",
    alignItems: "center",
  },
  profileImage: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
    backgroundColor: COLORS.secondary,
  },
  profileAvatar: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 48,
  },
  editPhotoBtn: {
    position: "absolute",
    bottom: 8,
    left: 90,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 5,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: "#0B0B0B",
  },
  editPhotoBtnText: {
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  pendingIndicator: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pendingText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  title: {
    fontSize: 20,
    color: COLORS.textPrimary,
    marginBottom: 18,
  },
});