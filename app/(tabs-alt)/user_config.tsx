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
import { Modal, TextInput, TouchableWithoutFeedback } from "react-native";
import * as ImagePicker from "expo-image-picker";

const PROFILE_SIZE = 135;

export default function AccountScreen() {
  const { user, setUser, refreshUser } = useUser();
  const [form, setForm] = useState(user);

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [canEditEmail, setCanEditEmail] = useState(false);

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

    console.log("Fetch a: ", `${API_USERS_URL}/users/me`);
    console.log("Payload a enviar:", payload);

    console.log("Payload:", payload);
    const response = await fetchWithAuth(`${API_USERS_URL}/users/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    console.log("Response status:", response.status);
    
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
    const uri = image.uri;

    const formData = new FormData();
    formData.append("file", {
      uri,
      name: "profile.jpg",
      type: "image/jpeg",
    } as any);

    try {
      const accessToken = await SecureStore.getItemAsync("access_token");
      const API_USERS_URL =
        process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
      const response = await fetch(`${API_USERS_URL}/users/photo-profile`, {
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

      const data = await response.json();
      // Actualizá el usuario en el contexto y el form
      setUser({ ...user, photo: data.photo_profile });
      setForm({ ...form, photo: data.photo_profile });
      showToast("Foto de perfil actualizada", "success");
      console.log("USER:", user);
    } catch (e: any) {
      showToast(e.message || "Error al subir la foto", "error");
    }
  }

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        await refreshUser();
      } catch (e: any) {
        showToast(
          e.message || "Error al obtener los datos del usuario",
          "error"
        );
      }
    };
    fetchUser();
  }, []);

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ ...toast, visible: false }), 2500);
  };

  const handleSave = async () => {
    try {
      const accessToken = await SecureStore.getItemAsync("access_token");
      if (!accessToken) throw new Error("No hay token de acceso");

      if (form.email !== user.email) {
        await updateUserEmail(form.email, accessToken);
      }

      await updateUserProfile(form, accessToken);
      await refreshUser();
      // setUser(form);
      showToast("Perfil actualizado exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al actualizar el perfil", "error");
    }
  };

  const handleCancel = () => {
    setForm(user);
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Tu cuenta" />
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
            {user.photo ? (
              <Image
                source={{ uri: user.photo }}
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
      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
      <Modal
        visible={showEmailModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowEmailModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowEmailModal(false)}>
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                backgroundColor: "#181818",
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 24,
                alignItems: "flex-start",
              }}
            >
              <AppText
                weight="bold"
                style={{ fontSize: 20, marginBottom: 8, color: "#ccc" }}
              >
                Buscá el código que te enviamos
              </AppText>
              <AppText
                style={{
                  color: "#ccc",
                  marginBottom: 24,
                  textAlign: "left",
                  fontSize: 16,
                  lineHeight: 18,
                }}
              >
                Para poder hacer cambios en tu cuenta, primero tenés que
                ingresar el código que te enviamos a {user.email}.
              </AppText>
              <TextInput
                style={{
                  width: "100%",
                  backgroundColor: "#222",
                  borderRadius: 8,
                  padding: 12,
                  color: "#fff",
                  marginBottom: 16,
                  fontSize: 16,
                  textAlign: "center",
                  fontFamily: "CircularStd-Book",
                }}
                placeholder="Ingresar código"
                placeholderTextColor="#888"
                value={verificationCode}
                onChangeText={setVerificationCode}
                keyboardType="number-pad"
              />
              <NextBtn
                onPress={handleVerifyEmailCode}
                style={{ width: "100%" }}
                disabled={verifying || verificationCode.length === 0}
              >
                Continuar
              </NextBtn>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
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
  title: {
    fontSize: 20,
    color: COLORS.textPrimary,
    marginBottom: 18,
  },
});
