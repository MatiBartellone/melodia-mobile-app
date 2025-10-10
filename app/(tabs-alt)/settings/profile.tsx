import React, { useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import UserConfigField from "@/components/config-fields/UserConfigField";
import { Feather } from "@expo/vector-icons";
import NextBtn from "@/components/buttons/NextBtn";
import Toast from "@/components/Toast";
import { useUser } from "@/context/user-context";
import fetchWithAuth from "@/utils/fetchWithAuth";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams } from "expo-router";

const PROFILE_SIZE = 135;
const { width: screenWidth } = Dimensions.get("window");
const CAROUSEL_WIDTH = screenWidth * 0.9;
const CAROUSEL_SPACING = 0;

function validateForm(form: any): string[] {
  const errors: string[] = [];

  if (!form.username || !form.username.trim()) {
    errors.push("El nombre de usuario es obligatorio");
  }

  return errors;
}

export default function AccountScreen() {
  const { user, refreshUser } = useUser();
  const [form, setForm] = useState({
    username: user.username,
    bio: user.bio,
  });
  const [tempPhoto, setTempPhoto] = useState<string | null>(null);
  const [photoToUpload, setPhotoToUpload] = useState<any>(null);
  const [artistPhotos, setArtistPhotos] = useState<string[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [socialLinks, setSocialLinks] = useState<string[]>([]);
  const [tempSocialLinks, setTempSocialLinks] = useState<string[]>([]);

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error" | "neutral";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  const handlePhotoScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const photoWidth = CAROUSEL_WIDTH + CAROUSEL_SPACING;
    const index = Math.round(offsetX / photoWidth);
    setCurrentPhotoIndex(index);
  };

  const getPhotoTransform = (index: number) => {
    const inputRange = [
      (index - 1) * (CAROUSEL_WIDTH + CAROUSEL_SPACING),
      index * (CAROUSEL_WIDTH + CAROUSEL_SPACING),
      (index + 1) * (CAROUSEL_WIDTH + CAROUSEL_SPACING),
    ];

    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.8, 1, 0.8],
      extrapolate: "clamp",
    });

    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0.5, 1, 0.5],
      extrapolate: "clamp",
    });

    return { scale, opacity };
  };

  const params = useLocalSearchParams();
  const handleBack = () => {
    const from = params.from as string;

    if (from === "settings") {
      return "/(tabs-alt)/settings";
    } else {
      return "/(tabs-alt)/me";
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      const fetchUserData = async () => {
        try {
          await refreshUser();
          setTempPhoto(null);
          setPhotoToUpload(null);
          setForm({
            username: user.username,
            bio: user.bio,
          });
        } catch (error) {
          // console.error("Error refreshing user data:", error);
        }
      };

      fetchUserData();
    }, [user.username, user.bio, user.id])
  );

  React.useEffect(() => {
    if (user.role === "artist") {
      setArtistPhotos(user.photos || []);
      setSocialLinks(user.links || []);
      setTempSocialLinks(user.links || []);
    }
  }, [user.id, user.role, user.photos, user.links]);

  const showToast = (
    message: string,
    type: "success" | "error" | "neutral"
  ) => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ ...toast, visible: false }), 2500);
  };

  async function updateUserProfile(form: any) {
    const API_USERS_URL =
      process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
    const payload = {
      username: form.username,
      bio: form.bio,
    };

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
    setTempPhoto(image.uri);
    setPhotoToUpload(image);
  }

  async function addArtistPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: false, // Asegurar que no use base64
      exif: false, // No incluir datos EXIF que pueden causar problemas
      allowsMultipleSelection: false, // Asegurar selección única
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }

    try {
      const selectedImage = result.assets[0];
      const formData = new FormData();

      // Crear un nombre único para evitar conflictos
      const timestamp = Date.now();
      const uniqueFileName = `artist_photo_${timestamp}.jpg`;

      formData.append("file", {
        uri: selectedImage.uri,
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

      // Actualizar el contexto global
      await refreshUser();

      showToast("Foto agregada exitosamente", "success");
    } catch (e: any) {
      console.error("Error al subir foto:", e);
      showToast(e.message || "Error al subir la foto", "error");
    }
  }

  async function deleteArtistPhoto(photoUrl: string) {
    try {
      const API_USERS_URL =
        process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
      const response = await fetchWithAuth(
        `${API_USERS_URL}/users/artist/photos`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photo_url: photoUrl }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "Error al eliminar la foto");
      }

      // Actualizar el estado local primero
      const newPhotos = artistPhotos.filter((photo) => photo !== photoUrl);
      setArtistPhotos(newPhotos);

      // Actualizar el contexto global también
      await refreshUser();

      showToast("Foto eliminada exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al eliminar la foto", "error");
      // Solo hacer refresh si hay error para restaurar estado
      await refreshUser();
      setArtistPhotos(user.photos || []);
    }
  }

  async function reorderArtistPhotos(newOrder: string[]) {
    try {
      const API_USERS_URL =
        process.env.EXPO_PUBLIC_USERS_SERVICE_URL || "http://localhost:8002";
      const response = await fetchWithAuth(
        `${API_USERS_URL}/users/artist/photos/reorder`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photos: newOrder }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "Error al reordenar fotos");
      }

      await refreshUser();
      showToast("Fotos reordenadas exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al reordenar fotos", "error");
      await refreshUser();
      setArtistPhotos(user.photos || []);
    }
  }

  async function updateSocialLinks() {
    try {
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
      await refreshUser();
      showToast("Links actualizados exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al actualizar links", "error");
    }
  }

  const renderCarouselItem = ({
    item,
    index,
  }: {
    item: string;
    index: number;
  }) => {
    return (
      <View style={styles.carouselPhotoContainer}>
        <Image source={{ uri: item }} style={styles.carouselPhoto} />

        {/* Botón eliminar */}
        <TouchableOpacity
          style={styles.deleteCarouselPhotoBtn}
          onPress={() => deleteArtistPhoto(item)}
        >
          <Feather name="x" size={18} color="#fff" />
        </TouchableOpacity>

        {/* Botón izquierda - fijo en la imagen */}
        <TouchableOpacity
          style={[
            styles.reorderBtn,
            styles.leftReorderBtn,
            { opacity: index > 0 ? 1 : 0 },
          ]}
          onPress={() => index > 0 && movePhotoLeft(index)}
          disabled={index <= 0}
        >
          <Feather name="chevron-left" size={20} color="#fff" />
        </TouchableOpacity>

        {/* Botón derecha - fijo en la imagen */}
        <TouchableOpacity
          style={[
            styles.reorderBtn,
            styles.rightReorderBtn,
            { opacity: index < artistPhotos.length - 1 ? 1 : 0 },
          ]}
          onPress={() =>
            index < artistPhotos.length - 1 && movePhotoRight(index)
          }
          disabled={index >= artistPhotos.length - 1}
        >
          <Feather name="chevron-right" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  };

  // Funciones para mover fotos
  const movePhotoLeft = (index: number) => {
    if (index > 0) {
      const newPhotos = [...artistPhotos];
      [newPhotos[index], newPhotos[index - 1]] = [
        newPhotos[index - 1],
        newPhotos[index],
      ];
      setArtistPhotos(newPhotos);
      reorderArtistPhotos(newPhotos);
    }
  };

  const movePhotoRight = (index: number) => {
    if (index < artistPhotos.length - 1) {
      const newPhotos = [...artistPhotos];
      [newPhotos[index], newPhotos[index + 1]] = [
        newPhotos[index + 1],
        newPhotos[index],
      ];
      setArtistPhotos(newPhotos);
      reorderArtistPhotos(newPhotos);
    }
  };

  const handleSave = async () => {
    try {
      const validationErrors = validateForm(form);
      if (validationErrors.length > 0) {
        showToast(validationErrors[0], "error");
        return;
      }

      await updateUserProfile(form);

      if (photoToUpload) {
        await uploadPhoto(photoToUpload);
        setTempPhoto(null);
        setPhotoToUpload(null);
      }

      await refreshUser();
      showToast("Perfil actualizado exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al actualizar la información", "error");
    }
  };

  const handleCancel = () => {
    setForm({
      username: user.username,
      bio: user.bio,
    });
    setTempPhoto(null);
    setPhotoToUpload(null);
    showToast("Cambios descartados", "neutral");
  };

  const getCurrentPhotoUri = () => {
    if (tempPhoto) return tempPhoto;
    if (user.photo) return user.photo;
    return null;
  };

  const screenTitle =
    user.role === "artist" ? "Perfil de artista" : "Perfil público";
  const initial = user.fullName ? user.fullName[0].toUpperCase() : "?";
  const usernameLabel =
    user.role === "artist" ? "Nombre artístico" : "Nombre de usuario";

  return (
    <View style={styles.container}>
      <HeaderAlt title={screenTitle} backTo={handleBack()} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={{
            alignItems: "flex-start",
            paddingBottom: 20,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.profileContainer}>
            {getCurrentPhotoUri() ? (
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
              <Feather name="edit-2" size={16} color={"#0B0B0B"} />
            </TouchableOpacity>
          </View>

          <UserConfigField
            label={usernameLabel}
            value={form.username}
            onChange={(nuevoValor) => {
              setForm({ ...form, username: nuevoValor });
            }}
          />

          <UserConfigField
            label="Biografía"
            value={form.bio}
            onChange={(nuevoValor) => {
              setForm({ ...form, bio: nuevoValor });
            }}
          />

          {/* Sección de fotos para artistas */}
          {user.role === "artist" && (
            <>
              <AppText weight="bold" style={styles.title}>
                Galería de fotos
              </AppText>

              {artistPhotos.length > 0 ? (
                <View style={styles.carouselContainer}>
                  <Animated.ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={handlePhotoScroll}
                    onScroll={Animated.event(
                      [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                      { useNativeDriver: false }
                    )}
                    snapToInterval={CAROUSEL_WIDTH + CAROUSEL_SPACING}
                    decelerationRate="fast"
                    contentContainerStyle={styles.carouselContent}
                    style={styles.carouselScrollView}
                    scrollEventThrottle={16}
                  >
                    {artistPhotos.map((photo, index) => {
                      const { scale, opacity } = getPhotoTransform(index);

                      return (
                        <Animated.View
                          key={`${photo}-${index}`}
                          style={[
                            styles.carouselItemWrapper,
                            {
                              transform: [{ scale }],
                              opacity,
                            },
                            index === 0 && styles.firstPhoto,
                            index === artistPhotos.length - 1 &&
                              styles.lastPhoto,
                          ]}
                        >
                          {renderCarouselItem({ item: photo, index })}
                        </Animated.View>
                      );
                    })}
                  </Animated.ScrollView>

                  {/* Indicadores del carousel */}
                  {artistPhotos.length > 1 && (
                    <View style={styles.photoIndicators}>
                      {artistPhotos.map((_, index) => (
                        <View
                          key={`indicator-${index}`} // ← Cambiar esta línea también
                          style={[
                            styles.indicator,
                            index === currentPhotoIndex &&
                              styles.activeIndicator,
                          ]}
                        />
                      ))}
                    </View>
                  )}

                  <AppText style={styles.carouselHint}>
                    Usa las flechas para reordenar las fotos
                  </AppText>
                </View>
              ) : (
                <View style={styles.emptyCarouselContainer}>
                  <AppText style={styles.emptyCarouselText}>
                    No tienes fotos en tu galería
                  </AppText>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.addPhotoCarouselBtn,
                  artistPhotos.length >= 5 && styles.disabledBtn, // Agregar estilo disabled
                ]}
                onPress={artistPhotos.length < 5 ? addArtistPhoto : undefined} // Condicionar onPress
                disabled={artistPhotos.length >= 5} // Deshabilitar el botón
              >
                <Feather
                  name="plus"
                  size={20}
                  color={
                    artistPhotos.length >= 5
                      ? COLORS.textSecondary
                      : COLORS.textPrimary
                  } // Cambiar color del ícono
                />
                <AppText
                  style={[
                    styles.addPhotoCarouselText,
                    artistPhotos.length >= 5 && styles.disabledText, // Agregar estilo disabled al texto
                  ]}
                >
                  {artistPhotos.length >= 5
                    ? "Máximo de fotos alcanzado (5/5)"
                    : `Agregar foto (${artistPhotos.length}/5)`}
                </AppText>
              </TouchableOpacity>

              {/* Sección de redes sociales */}
              <AppText weight="bold" style={styles.sectionTitle}>
                Redes sociales
              </AppText>

              {tempSocialLinks.map((link, index) => (
                <UserConfigField
                  key={index}
                  label={`Red social ${index + 1}`}
                  value={link}
                  onChange={(newValue) => {
                    const newLinks = [...tempSocialLinks];
                    newLinks[index] = newValue;
                    setTempSocialLinks(newLinks);
                  }}
                />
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

              <NextBtn
                onPress={updateSocialLinks}
                style={styles.updateLinksBtn}
                textStyle={{ fontSize: 14 }}
              >
                Actualizar redes sociales
              </NextBtn>
            </>
          )}

          <View style={styles.buttonsContainer}>
            <NextBtn onPress={handleSave} style={{ width: 250 }}>
              Guardar perfil
            </NextBtn>
            <NextBtn onPress={handleCancel} style={styles.cancelButton}>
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
    left: 105,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 5,
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: COLORS.textPrimary,
  },
  title: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginTop: 24,
    marginBottom: 16,
    width: "100%",
  },
  // Estilos del carrusel
  reorderButtons: {
    position: "absolute",
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  carouselContainer: {
    width: "100%",
    marginBottom: 16,
  },
  carouselScrollView: {
    marginHorizontal: -16, // Compensar el padding del container padre
  },
  carouselWithControls: {
    position: "relative",
  },
  carouselContent: {
    paddingHorizontal: 0,
  },
  carouselItemWrapper: {
    width: CAROUSEL_WIDTH,
    height: CAROUSEL_WIDTH,
    marginRight: CAROUSEL_SPACING,
    justifyContent: "center",
    alignItems: "center",
  },
  carouselPhotoContainer: {
    position: "relative",
    width: CAROUSEL_WIDTH,
    height: CAROUSEL_WIDTH,
  },
  carouselPhotoActive: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  firstPhoto: {
    marginLeft: (screenWidth - CAROUSEL_WIDTH) / 2, // Centrar la primera foto
  },
  lastPhoto: {
    marginRight: (screenWidth - CAROUSEL_WIDTH) / 2, // Centrar la última foto
  },
  carouselPhoto: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
  },
  photoIndicators: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 12,
    marginBottom: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.textSecondary,
    marginHorizontal: 4,
    opacity: 0.3,
  },
  activeIndicator: {
    backgroundColor: COLORS.textPrimary,
    opacity: 1,
  },
  deleteCarouselPhotoBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  reorderBtn: {
    position: "absolute",
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    bottom: 12, // Posición fija desde el bottom de cada imagen
  },
  leftReorderBtn: {
    left: 12, // Extremo inferior izquierdo de cada imagen
  },
  rightReorderBtn: {
    right: 12, // Extremo inferior derecho de cada imagen
  },
  carouselHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
    fontStyle: "italic",
  },
  emptyCarouselContainer: {
    width: "100%",
    height: 200,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
    borderStyle: "dashed",
    borderRadius: 12,
    marginBottom: 16,
  },
  emptyCarouselText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    textAlign: "center",
  },
  addPhotoCarouselBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 8,
    marginBottom: 16,
  },
  addPhotoCarouselText: {
    color: COLORS.textPrimary,
    marginLeft: 8,
    fontSize: 16,
  },
  disabledBtn: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderColor: COLORS.textSecondary,
    opacity: 0.6,
  },
  disabledText: {
    color: COLORS.textSecondary,
  },
  // Estilos de redes sociales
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
  updateLinksBtn: {
    backgroundColor: COLORS.tertiary,
    marginBottom: 16,
    alignSelf: "center",
  },
  buttonsContainer: {
    width: "100%",
    marginBottom: 16,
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
});
