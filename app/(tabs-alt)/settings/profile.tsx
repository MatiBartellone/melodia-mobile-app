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
  ActivityIndicator,
} from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import UserConfigField from "@/components/config-fields/UserConfigField";
import { Feather } from "@expo/vector-icons";
import NextBtn from "@/components/buttons/NextBtn";
import Toast from "@/components/toasts/Toast";
import { useUser } from "@/context/user-context";
import fetchWithAuth from "@/utils/fetchWithAuth";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import BiographyField from "@/components/config-fields/BioField";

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

  // Estados para manejar fotos temporalmente
  const [tempArtistPhotos, setTempArtistPhotos] = useState<string[]>([]);
  const [photosToAdd, setPhotosToAdd] = useState<any[]>([]);
  const [photosToDelete, setPhotosToDelete] = useState<string[]>([]);
  const [photosReordered, setPhotosReordered] = useState<boolean>(false);

  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [tempSocialLinks, setTempSocialLinks] = useState<string[]>([]);

  const [justSaved, setJustSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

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
      return "/(tabs-alt)/user/me";
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      const fetchUserData = async () => {
        try {
          setIsLoading(true);
          await refreshUser();
          resetAllStates();
        } catch (error) {
          // console.error("Error refreshing user data:", error);
        } finally {
          setIsLoading(false);
        }
      };

      fetchUserData();
    }, [user.username, user.bio, user.id])
  );

  React.useEffect(() => {
    if (user.role === "artist" && !justSaved) {
      setTempArtistPhotos(user.photos || []);
      setTempSocialLinks(user.links || []);
    }
    if (justSaved) {
      setJustSaved(false);
    }
  }, [user.id, user.role, user.photos, user.links]);

  // Función para resetear todos los estados temporales
  const resetAllStates = () => {
    setTempPhoto(null);
    setPhotoToUpload(null);
    setForm({
      username: user.username,
      bio: user.bio,
    });
    setTempArtistPhotos(user.photos || []);
    setPhotosToAdd([]);
    setPhotosToDelete([]);
    setPhotosReordered(false);
    setTempSocialLinks(user.links || []);
  };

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
      username: form.username,
      bio: form.bio,
    };

    const response = await fetchWithAuth(`${API_USERS_URL}/users/me`, {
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

  async function uploadPhoto(imageData: any) {
    const API_USERS_URL =
      process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/users" || "http://localhost:8002";

    const formData = new FormData();
    formData.append("file", {
      uri: imageData.uri,
      name: "profile.jpg",
      type: "image/jpeg",
    } as any);

    const response = await fetchWithAuth(
      `${API_USERS_URL}/users/me/profile-photo`,
      {
        method: "PATCH",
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

  // Función temporal para agregar foto (no envía al servidor)
  async function addArtistPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: false,
      exif: false,
      allowsMultipleSelection: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }

    const selectedImage = result.assets[0];

    // Agregar al estado temporal
    setPhotosToAdd([...photosToAdd, selectedImage]);

    // Crear una URL temporal para mostrar la imagen
    const tempUri = selectedImage.uri;
    setTempArtistPhotos([...tempArtistPhotos, tempUri]);
  }

  // Función temporal para eliminar foto (no envía al servidor)
  function deleteArtistPhotoTemp(photoUrl: string) {
    // Si es una foto existente del servidor, la marcamos para eliminar
    if (user.photos?.includes(photoUrl)) {
      setPhotosToDelete([...photosToDelete, photoUrl]);
    } else {
      // Si es una foto que acabamos de agregar, la removemos de photosToAdd
      const photoIndex = tempArtistPhotos.indexOf(photoUrl);
      const addedPhotoIndex = photoIndex - (user.photos?.length || 0);
      if (addedPhotoIndex >= 0) {
        const newPhotosToAdd = [...photosToAdd];
        newPhotosToAdd.splice(addedPhotoIndex, 1);
        setPhotosToAdd(newPhotosToAdd);
      }
    }

    // Remover del estado temporal
    const newTempPhotos = tempArtistPhotos.filter(
      (photo) => photo !== photoUrl
    );
    setTempArtistPhotos(newTempPhotos);
  }

  // Función temporal para reordenar fotos (no envía al servidor)
  function reorderArtistPhotosTemp(newOrder: string[]) {
    setTempArtistPhotos(newOrder);
    setPhotosReordered(true);
  }

  // Funciones para aplicar los cambios al servidor
  async function applyPhotoChanges() {
    const API_USERS_URL =
      process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/users" || "http://localhost:8002";

    try {
      // 1. Eliminar fotos marcadas para eliminar
      for (const photoUrl of photosToDelete) {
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
          throw new Error(errorData.detail || "Error al eliminar foto");
        }
      }

      // 2. Agregar nuevas fotos
      for (const photoData of photosToAdd) {
        const formData = new FormData();
        formData.append("file", {
          uri: photoData.uri,
          name: "artist_photo.jpg",
          type: "image/jpeg",
        } as any);

        const response = await fetchWithAuth(
          `${API_USERS_URL}/users/artist/photos`,
          {
            method: "PUT",
            body: formData,
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.detail || "Error al subir foto");
        }
      }

      // 3. Reordenar si es necesario
      if (photosReordered) {
        // Filtrar solo las fotos que realmente existen en el servidor
        const validPhotos = tempArtistPhotos.filter(
          (photo) =>
            !photosToAdd.some((newPhoto) => newPhoto.uri === photo) &&
            !photosToDelete.includes(photo)
        );

        if (validPhotos.length > 0) {
          const response = await fetchWithAuth(
            `${API_USERS_URL}/users/artist/photos/reorder`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ photos: validPhotos }),
            }
          );

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || "Error al reordenar fotos");
          }
        }
      }
    } catch (error) {
      throw error;
    }
  }

  async function applySocialLinksChanges() {
    try {
      const validLinks = tempSocialLinks.filter((link) => link.trim() !== "");

      const API_USERS_URL =
        process.env.EXPO_PUBLIC_API_GATEWAY_URL + "/users" || "http://localhost:8002";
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
    } catch (error) {
      throw error;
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
          onPress={() => deleteArtistPhotoTemp(item)}
        >
          <Feather name="x" size={18} color="#fff" />
        </TouchableOpacity>

        {/* Botón izquierda */}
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

        {/* Botón derecha */}
        <TouchableOpacity
          style={[
            styles.reorderBtn,
            styles.rightReorderBtn,
            { opacity: index < tempArtistPhotos.length - 1 ? 1 : 0 },
          ]}
          onPress={() =>
            index < tempArtistPhotos.length - 1 && movePhotoRight(index)
          }
          disabled={index >= tempArtistPhotos.length - 1}
        >
          <Feather name="chevron-right" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  };

  // Funciones para mover fotos (ahora solo modifican el estado temporal)
  const movePhotoLeft = (index: number) => {
    if (index > 0) {
      const newPhotos = [...tempArtistPhotos];
      [newPhotos[index], newPhotos[index - 1]] = [
        newPhotos[index - 1],
        newPhotos[index],
      ];
      reorderArtistPhotosTemp(newPhotos);
    }
  };

  const movePhotoRight = (index: number) => {
    if (index < tempArtistPhotos.length - 1) {
      const newPhotos = [...tempArtistPhotos];
      [newPhotos[index], newPhotos[index + 1]] = [
        newPhotos[index + 1],
        newPhotos[index],
      ];
      reorderArtistPhotosTemp(newPhotos);
    }
  };

  const handleSave = async () => {
    try {
      const validationErrors = validateForm(form);
      if (validationErrors.length > 0) {
        showToast(validationErrors[0], "error");
        return;
      }

      setIsSaving(true);
      setJustSaved(true);

      await updateUserProfile(form);

      if (photoToUpload) {
        await uploadPhoto(photoToUpload);
      }

      if (
        user.role === "artist" &&
        (photosToAdd.length > 0 || photosToDelete.length > 0 || photosReordered)
      ) {
        await applyPhotoChanges();
      }

      if (user.role === "artist") {
        await applySocialLinksChanges();
      }

      await refreshUser();

      // Resetear estados temporales
      setTempPhoto(null);
      setPhotoToUpload(null);
      setPhotosToAdd([]);
      setPhotosToDelete([]);
      setPhotosReordered(false);

      showToast("Perfil actualizado exitosamente", "success");
    } catch (e: any) {
      showToast(e.message || "Error al actualizar la información", "error");
      setJustSaved(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    resetAllStates();
    showToast("Cambios descartados", "neutral");
  };

  const getCurrentPhotoUri = () => {
    if (tempPhoto) return tempPhoto;
    if (user.profilePhoto) return user.profilePhoto;
    return null;
  };

  const hasChanges = () => {
    const formChanged =
      form.username !== user.username || form.bio !== user.bio;
    const photoChanged = tempPhoto !== null;
    const artistPhotosChanged =
      photosToAdd.length > 0 || photosToDelete.length > 0 || photosReordered;
    const socialLinksChanged =
      JSON.stringify(tempSocialLinks.filter((link) => link.trim() !== "")) !==
      JSON.stringify((user.links || []).filter((link) => link.trim() !== ""));

    return (
      formChanged || photoChanged || artistPhotosChanged || socialLinksChanged
    );
  };

  const removeSocialLink = (index: number) => {
    const newLinks = tempSocialLinks.filter((_, i) => i !== index);
    setTempSocialLinks(newLinks);
  };

  const screenTitle =
    user.role === "artist" ? "Perfil de artista" : "Perfil público";
  const initial = user.fullName ? user.fullName[0].toUpperCase() : "?";
  const usernameLabel =
    user.role === "artist" ? "Nombre artístico" : "Nombre de usuario";

  if (isLoading) {
    return (
      <View style={styles.container}>
        <HeaderAlt title={screenTitle} backTo={handleBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.tertiary} />
        </View>
      </View>
    );
  }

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
              <Feather name="edit-2" size={16} color={COLORS.background} />
            </TouchableOpacity>
          </View>

          <UserConfigField
            label={usernameLabel}
            value={form.username}
            onChange={(nuevoValor) => {
              setForm({ ...form, username: nuevoValor });
            }}
          />

          <BiographyField
            label="Biografía"
            value={form.bio}
            onChange={(nuevoValor) => {
              setForm({ ...form, bio: nuevoValor });
            }}
            placeholder={
              user.role === "artist" 
                ? "Cuéntanos sobre tu música, tu historia como artista..."
                : "Cuéntanos un poco sobre ti..."
            }
            maxLength={500}
          />

          {/* Sección de fotos para artistas */}
          {user.role === "artist" && (
            <>
              <AppText weight="bold" style={styles.title}>
                Galería de fotos
              </AppText>

              {tempArtistPhotos.length > 0 ? (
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
                    {tempArtistPhotos.map((photo, index) => {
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
                            index === tempArtistPhotos.length - 1 &&
                              styles.lastPhoto,
                          ]}
                        >
                          {renderCarouselItem({ item: photo, index })}
                        </Animated.View>
                      );
                    })}
                  </Animated.ScrollView>

                  {/* Indicadores del carousel */}
                  {tempArtistPhotos.length > 1 && (
                    <View style={styles.photoIndicators}>
                      {tempArtistPhotos.map((_, index) => (
                        <View
                          key={`indicator-${index}`}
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
                  tempArtistPhotos.length >= 5 && styles.disabledBtn,
                ]}
                onPress={
                  tempArtistPhotos.length < 5 ? addArtistPhoto : undefined
                }
                disabled={tempArtistPhotos.length >= 5}
              >
                <Feather
                  name="plus"
                  size={20}
                  color={
                    tempArtistPhotos.length >= 5
                      ? COLORS.textSecondary
                      : COLORS.textPrimary
                  }
                />
                <AppText
                  style={[
                    styles.addPhotoCarouselText,
                    tempArtistPhotos.length >= 5 && styles.disabledText,
                  ]}
                >
                  {tempArtistPhotos.length >= 5
                    ? "Máximo de fotos alcanzado (5/5)"
                    : `Agregar foto (${tempArtistPhotos.length}/5)`}
                </AppText>
              </TouchableOpacity>

              {/* Sección de redes sociales */}
              <View style={styles.socialSectionHeader}>
                <AppText weight="bold" style={styles.sectionTitle}>
                  Redes sociales
                </AppText>
                {tempSocialLinks.length < 5 && (
                  <TouchableOpacity
                    style={styles.addLinkHeaderBtn}
                    onPress={() => setTempSocialLinks([...tempSocialLinks, ""])}
                  >
                    <Feather name="plus" size={18} color={COLORS.textPrimary} />
                  </TouchableOpacity>
                )}
              </View>

              {tempSocialLinks.length > 0 ? (
                <View style={styles.socialLinksContainer}>
                  {tempSocialLinks.map((link, index) => (
                    <View key={index} style={styles.socialLinkItem}>
                      <View style={styles.socialLinkInputContainer}>
                        <Feather
                          name="link"
                          size={18}
                          color={COLORS.textSecondary}
                          style={styles.linkIcon}
                        />
                        <UserConfigField
                          label=""
                          value={link}
                          onChange={(newValue) => {
                            const newLinks = [...tempSocialLinks];
                            newLinks[index] = newValue;
                            setTempSocialLinks(newLinks);
                          }}
                          placeholder={`Enlace de red social ${index + 1}`}
                          style={styles.socialLinkInput}
                        />
                      </View>
                      <TouchableOpacity
                        style={styles.removeLinkBtn}
                        onPress={() => removeSocialLink(index)}
                      >
                        <Feather
                          name="x"
                          size={16}
                          color={COLORS.textSecondary}
                        />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptySocialLinksContainer}>
                  <Feather name="link" size={24} color={COLORS.textSecondary} />
                  <AppText style={styles.emptySocialLinksText}>
                    No tienes redes sociales agregadas
                  </AppText>
                  <AppText style={styles.emptySocialLinksSubtext}>
                    Toca el botón + para agregar una
                  </AppText>
                </View>
              )}
            </>
          )}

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
                `Guardar perfil`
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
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
  socialSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    margin: 0,
  },
  addLinkHeaderBtn: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 20,
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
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
  socialLinksContainer: {
    width: "100%",
    marginBottom: 16,
  },
  socialLinkItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  socialLinkInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  linkIcon: {
    marginRight: 12,
  },
  socialLinkInput: {
    flex: 1,
    backgroundColor: "transparent",
    borderWidth: 0,
    margin: 0,
    padding: 0,
  },
  removeLinkBtn: {
    padding: 8,
    marginLeft: 8,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  emptySocialLinksContainer: {
    width: "100%",
    height: 120,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
    borderStyle: "dashed",
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  emptySocialLinksText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
  },
  emptySocialLinksSubtext: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
    opacity: 0.7,
  },
  addLinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.tertiary,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: "rgba(139,69,255,0.05)",
  },
  addLinkText: {
    color: COLORS.tertiary,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "500",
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
});
