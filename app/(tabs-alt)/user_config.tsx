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
import UserConfigField from "@/components/config-fields/UserConfigField";
import { Feather } from "@expo/vector-icons";
import UserConfigDropdown from "@/components/config-fields/UserConfigDropdown";
import { useUser } from "@/context/user-context";
import UserConfigDateField from "@/components/config-fields/UserConfigDateField";
import { KeyboardAvoidingView, Platform } from "react-native";
import NextBtn from "@/components/buttons/NextBtn";
import Toast from "@/components/Toast";
import fetchWithAuth from "@/utils/fetchWithAuth";
import * as ImagePicker from "expo-image-picker";
import EmailVerificationModal from "@/components/modals/EmailVerificationModal";
import { isValidName, isValidEmail, isValidPhone } from "@/utils/validation";
import { useFocusEffect } from "expo-router";
import PhoneInput from "@/components/config-fields/UserConfigPhoneField";
import { authService } from "@/services/authService";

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

  if (form.phone && !isValidPhone(form.phone)) {
    errors.push("El formato del teléfono no es válido");
  }

  return errors;
}

export default function UserConfigScreen() {
  const { user, refreshUser } = useUser();
  const [form, setForm] = useState(user);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [canEditEmail, setCanEditEmail] = useState(false);
  const [tempPhoto, setTempPhoto] = useState<string | null>(null); // Foto seleccionada pero no guardada
  const [photoToUpload, setPhotoToUpload] = useState<any>(null); // Datos de la imagen para subir
  const [artistPhotos, setArtistPhotos] = useState<string[]>([]);
  const [socialLinks, setSocialLinks] = useState<string[]>([]);
  const [tempSocialLinks, setTempSocialLinks] = useState<string[]>([]);

  useFocusEffect(
    React.useCallback(() => {
      const fetchUserData = async () => {
        try {
          await refreshUser();
          await loadArtistData();
          setTempPhoto(null);
          setPhotoToUpload(null);
          setForm(user);
        } catch (error) {
          // console.error("Error refreshing user data:", error);
        }
      };

      fetchUserData();
    }, [user.role])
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

  const handleVerifyEmailCode = async (code: string) => {
    setVerifying(true);
    try {
      const API_AUTH_URL =
        process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";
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

  const initial = user.fullName ? user.fullName[0].toUpperCase() : "?";
  const usernameLabel =
    user.role === "artist" ? "Nombre artístico" : "Nombre de usuario";

  async function updateUserProfile(form: any) {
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

    console.log("Updating user profile with payload:", payload);

    const response = await fetchWithAuth(`${API_USERS_URL}/users/me`, {
      method: "PUT",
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

  async function updateUserEmail(newEmail: string) {
    const API_AUTH_URL =
      process.env.EXPO_PUBLIC_AUTH_SERVICE_URL || "http://localhost:8001";
    const response = await fetchWithAuth(`${API_AUTH_URL}/me/email`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: newEmail }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Error al actualizar el email");
    }

    const data = await response.json();
    if (data.access_token && data.refresh_token) {
      console.log("🔄 Saving new tokens after email update");
      await authService.setTokens(data.access_token, data.refresh_token);
    }
  }

  async function uploadPhoto(imageData: any) {
    const API_USERS_URL =
      process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";

    const formData = new FormData();
    formData.append("file", {
      uri: imageData.uri,
      name: "profile.jpg",
      type: "image/jpeg",
    } as any);

    const response = await fetchWithAuth(
      `${API_USERS_URL}/users/photo-profile`,
      {
        method: "POST",
        body: formData,
      }
    );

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

  // Agregar funciones para manejar fotos de artista
  async function addArtistPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3], // Aspecto diferente para fotos de galería
      quality: 0.8,
    });

    if (result.canceled) return;

    try {
      const formData = new FormData();
      formData.append("file", {
        uri: result.assets[0].uri,
        name: "artist_photo.jpg",
        type: "image/jpeg",
      } as any);

      const API_USERS_URL =
        process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
      const response = await fetchWithAuth(
        `${API_USERS_URL}/users/artist/photos`,
        {
          method: "PUT",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "Error al subir la foto");
      }

      // Recargar fotos
      await loadArtistData();
      showToast("Foto agregada exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al subir la foto", "error");
    }
  }

  async function updateSocialLinks() {
    try {
      // ✅ Filtrar links vacíos antes de enviar
      const validLinks = tempSocialLinks.filter((link) => link.trim() !== "");

      const API_USERS_URL =
        process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
      const response = await fetchWithAuth(
        `${API_USERS_URL}/users/artist/social-links`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ links: validLinks }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "Error al actualizar links");
      }

      setSocialLinks([...validLinks]);
      setTempSocialLinks([...validLinks]);
      showToast("Links actualizados exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al actualizar links", "error");
    }
  }

  // Cargar datos específicos de artista
  async function loadArtistData() {
    if (user.role !== "artist") return;

    try {
      const API_USERS_URL =
        process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";

      // Cargar datos del artista (incluyendo fotos y links)
      const response = await fetchWithAuth(
        `${API_USERS_URL}/users/artist/${user.id}`
      );
      if (response.ok) {
        const artistData = await response.json();
        setArtistPhotos(artistData.photos || []);
        setSocialLinks(artistData.links || []);
        setTempSocialLinks(artistData.links || []);
      }
    } catch (error) {
      console.error("Error loading artist data:", error);
    }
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
      const validationErrors = validateForm(form);
      if (validationErrors.length > 0) {
        showToast(validationErrors[0], "error");
        return;
      }

      // Actualizar email si cambió
      if (form.email !== user.email) {
        await updateUserEmail(form.email);
      }

      await updateUserProfile(form);

      // Subir foto si hay una nueva seleccionada
      if (photoToUpload) {
        await uploadPhoto(photoToUpload);
        setTempPhoto(null);
        setPhotoToUpload(null);
      }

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
      <HeaderAlt title="Editar perfil" backTo="/(tabs-alt)/me" />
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
            {getCurrentPhotoUri() &&
            typeof getCurrentPhotoUri() === "string" ? (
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
          <UserConfigField
            label="Biografía"
            value={form.bio}
            onChange={(nuevoValor) => {
              setForm({ ...form, bio: nuevoValor });
            }}
          />
          <AppText weight="bold" style={styles.title}>
            Información de contacto
          </AppText>
          <PhoneInput
            label="Teléfono"
            value={form.phone}
            onChange={(formattedPhone, rawPhone) => {
              setForm({ ...form, phone: formattedPhone });
            }}
          />
          <UserConfigField
            label="Dirección"
            value={form.address}
            onChange={(nuevoValor) => {
              setForm({ ...form, address: nuevoValor });
            }}
          />

          {user.role === "artist" && (
            <>
              {/* Sección de Fotos de Galería */}
              <AppText weight="bold" style={styles.title}>
                Galería de fotos
              </AppText>
              <View style={styles.artistPhotosContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {artistPhotos.map((photo, index) => (
                    <Image
                      key={index}
                      source={{ uri: photo }}
                      style={styles.artistPhoto}
                    />
                  ))}
                  {artistPhotos.length < 5 && (
                    <TouchableOpacity
                      style={styles.addPhotoBtn}
                      onPress={addArtistPhoto}
                    >
                      <Feather
                        name="plus"
                        size={24}
                        color={COLORS.textSecondary}
                      />
                      <AppText style={styles.addPhotoText}>
                        Agregar foto
                      </AppText>
                    </TouchableOpacity>
                  )}
                </ScrollView>
                <AppText style={styles.photoHint}>
                  Podés subir hasta 5 fotos ({artistPhotos.length}/5)
                </AppText>
              </View>

              {/* Sección de Redes Sociales */}
              <AppText weight="bold" style={styles.title}>
                Redes sociales
              </AppText>
              <View style={styles.socialLinksContainer}>
                {tempSocialLinks.map((link, index) => (
                  <View key={index} style={styles.socialLinkItem}>
                    <View style={styles.socialLinkInputContainer}>
                      <UserConfigField
                        label={`Link ${index + 1}`}
                        value={link}
                        onChange={(newValue) => {
                          const newLinks = [...tempSocialLinks];
                          newLinks[index] = newValue;
                          setTempSocialLinks(newLinks);
                        }}
                      />
                    </View>
                  </View>
                ))}

                {tempSocialLinks.length < 5 && (
                  <TouchableOpacity
                    style={styles.addLinkBtn}
                    onPress={() => setTempSocialLinks([...tempSocialLinks, ""])}
                  >
                    <Feather name="plus" size={16} color={COLORS.tertiary} />
                    <AppText style={styles.addLinkText}>
                      Agregar red social
                    </AppText>
                  </TouchableOpacity>
                )}

                {/* Botón para guardar solo los links sociales */}
                <TouchableOpacity
                  style={styles.saveSocialBtn}
                  onPress={updateSocialLinks}
                >
                  <AppText style={styles.saveSocialText}>
                    Actualizar redes sociales
                  </AppText>
                </TouchableOpacity>
              </View>
            </>
          )}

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

  // Estilos para fotos de artista
  artistPhotosContainer: {
    width: "100%",
    marginBottom: 24,
  },
  artistPhoto: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: COLORS.secondary,
  },
  addPhotoBtn: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  addPhotoText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    textAlign: "center",
    marginTop: 4,
  },
  photoHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },

  // Estilos para redes sociales
  socialLinksContainer: {
    width: "100%",
    marginBottom: 24,
  },
  socialLinkItem: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 12,
    width: "100%",
    maxWidth: "100%", // ✅ Asegurar que no exceda el contenedor
  },
  socialLinkInputContainer: {
    flex: 1, // ✅ Toma todo el espacio disponible
    
  },
  addLinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiary,
    borderRadius: 8,
    marginBottom: 16,
  },
  addLinkText: {
    color: COLORS.tertiary,
    marginLeft: 8,
  },
  saveSocialBtn: {
    backgroundColor: COLORS.tertiary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: "center",
  },
  saveSocialText: {
    color: "#fff",
    fontWeight: "600",
  },
});
