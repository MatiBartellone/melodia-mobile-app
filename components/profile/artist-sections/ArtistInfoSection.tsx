import React, { useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Image,
  TouchableOpacity,
  Dimensions,
  Linking,
  Animated,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { router } from "expo-router";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const PHOTO_SIZE = SCREEN_WIDTH * 0.8;
const CAROUSEL_SPACING = 0;

interface ArtistInfoSectionProps {
  user: {
    bio?: string;
    monthly_listeners?: number;
    photos?: string[];
    links?: string[];
  };
  isOwnProfile?: boolean;
  artistRanking: number | undefined;
}

// Mapeo de URLs a redes sociales
const getSocialMediaInfo = (url: string) => {
  const domain = url.toLowerCase();

  if (domain.includes("instagram"))
    return { icon: "instagram", name: "Instagram" };
  if (domain.includes("twitter") || domain.includes("x.com"))
    return { icon: "twitter", name: "Twitter" };
  if (domain.includes("facebook"))
    return { icon: "facebook", name: "Facebook" };
  if (domain.includes("youtube")) return { icon: "youtube", name: "YouTube" };
  if (domain.includes("tiktok")) return { icon: "video", name: "TikTok" };
  if (domain.includes("wikipedia"))
    return { icon: "wikipedia", name: "Wikipedia" };

  return { icon: "link", name: "Sitio web" };
};

export default function ArtistInformationSection({
  user,
  isOwnProfile = false,
  artistRanking,
}: ArtistInfoSectionProps & { artistRanking?: number }) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;

  // Datos temporales
  const monthlyListeners =
    typeof user.monthly_listeners === "number" ? user.monthly_listeners : 200;
  const bio = user.bio || "";
  const photos = user.photos || [];
  const socialLinks = user.links || [];

  const handlePhotoScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const photoWidth = PHOTO_SIZE + CAROUSEL_SPACING;
    const index = Math.round(offsetX / photoWidth);
    setCurrentPhotoIndex(index);
  };

  const handleSocialLinkPress = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      }
    } catch (error) {
      console.error("Error opening URL:", error);
    }
  };

  const getPhotoTransform = (index: number) => {
    const inputRange = [
      (index - 1) * (PHOTO_SIZE + CAROUSEL_SPACING),
      index * (PHOTO_SIZE + CAROUSEL_SPACING),
      (index + 1) * (PHOTO_SIZE + CAROUSEL_SPACING),
    ];

    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.8, 1, 0.8], // La foto central se ve al 100%, las laterales al 80%
      extrapolate: "clamp",
    });

    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0.5, 1, 0.5], // La foto central opacidad 100%, las laterales 50%
      extrapolate: "clamp",
    });

    return { scale, opacity };
  };

  function renderEmptyInfoBox(isOwnProfile: boolean) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyContent}>
          <AppText style={styles.emptyTitle}>
            {isOwnProfile
              ? "Agrega información sobre ti"
              : "Este artista aún no ha agregado información sobre sí mismo"}
          </AppText>
          <AppText style={styles.emptySubtitle}>
            {isOwnProfile
              ? "Completa tu perfil para que tus fans te conozcan mejor"
              : "Vuelve más tarde para ver si hay información disponible"}
          </AppText>
          {isOwnProfile && (
            <TouchableOpacity
              style={styles.addInfoButton}
              onPress={() =>
                router.push("/(tabs-alt)/settings/profile?from=profile")
              }
            >
              <AppText style={styles.addInfoButtonText}>
                Agregar información
              </AppText>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const shouldShowEmptyInfo =
    !bio &&
    photos.length === 0 &&
    socialLinks.length === 0 &&
    monthlyListeners === 0;

  if (shouldShowEmptyInfo) {
    return (
      <View style={styles.container}>{renderEmptyInfoBox(isOwnProfile)}</View>
    );
  }

  return (
    <View style={[styles.container, {marginBottom: 60}]}>
      {/* Carousel de fotos */}
      {photos.length > 0 && (
        <View style={styles.photoCarouselContainer}>
          <Animated.ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handlePhotoScroll}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { x: scrollX } } }],
              { useNativeDriver: false }
            )}
            snapToInterval={PHOTO_SIZE + CAROUSEL_SPACING}
            decelerationRate="fast"
            contentContainerStyle={styles.photoCarouselContent}
            style={styles.photoCarousel}
            scrollEventThrottle={16}
          >
            {photos.map((photo, index) => {
              const { scale, opacity } = getPhotoTransform(index);

              return (
                <Animated.View
                  key={index}
                  style={[
                    styles.photoContainer,
                    {
                      transform: [{ scale }],
                      opacity,
                    },
                    index === 0 && styles.firstPhoto,
                    index === photos.length - 1 && styles.lastPhoto,
                  ]}
                >
                  <Image
                    source={{ uri: photo }}
                    style={styles.photo}
                    resizeMode="cover"
                  />
                </Animated.View>
              );
            })}
          </Animated.ScrollView>

          {/* Indicadores del carousel */}
          {photos.length > 1 && (
            <View style={styles.photoIndicators}>
              {photos.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.indicator,
                    index === currentPhotoIndex && styles.activeIndicator,
                  ]}
                />
              ))}
            </View>
          )}
        </View>
      )}

      {artistRanking && artistRanking > 0 && (
        <View style={styles.rankingCircle}>
          <AppText weight="bold" style={styles.rankingNumber}>{artistRanking}°</AppText>
          <AppText style={styles.rankingText}>en el mundo</AppText>
        </View>
      )}

      {/* Estadísticas de oyentes */}
      <View style={styles.statsContainer}>
        {monthlyListeners > 0 && (
          <View>
            <AppText weight="bold" style={styles.listenersNumber}>
              {monthlyListeners.toLocaleString()}
            </AppText>
            <AppText style={styles.listenersLabel}>OYENTES MENSUALES</AppText>
          </View>
        )}
      </View>

      {/* Biografía/Descripción */}
      <View style={styles.bioContainer}>
        <AppText style={styles.bioText}>{bio}</AppText>
      </View>

      {/* Redes sociales */}
      {socialLinks.length > 0 && (
        <View style={styles.socialContainer}>
          <AppText weight="medium" style={styles.socialTitle}>
            Redes sociales
          </AppText>

          {socialLinks.map((link, index) => {
            const socialInfo = getSocialMediaInfo(link);
            return (
              <TouchableOpacity
                key={index}
                style={styles.socialItem}
                onPress={() => handleSocialLinkPress(link)}
              >
                <Feather
                  name={socialInfo.icon as any}
                  size={20}
                  color={COLORS.textSecondary}
                />
                <AppText style={styles.socialText}>{socialInfo.name}</AppText>
                <Feather
                  name="external-link"
                  size={16}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },

  // Carousel de fotos
  photoCarouselContainer: {
    marginBottom: 30,
  },
  photoCarousel: {
    marginHorizontal: -16, // Compensar el padding del container
  },
  photoCarouselContent: {
    paddingHorizontal: 0,
  },
  photoContainer: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE, // Hacer que el container también sea cuadrado
    marginRight: CAROUSEL_SPACING,
    justifyContent: "center",
    alignItems: "center",
  },
  firstPhoto: {
    marginLeft: (SCREEN_WIDTH - PHOTO_SIZE) / 2, // Centrar la primera foto
  },
  lastPhoto: {
    marginRight: (SCREEN_WIDTH - PHOTO_SIZE) / 2, // Centrar la última foto
  },
  photo: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE, // Hacer las fotos cuadradas
    borderRadius: 12,
  },
  photoIndicators: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 12,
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

  // Estadísticas
  statsContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  listenersNumber: {
    fontSize: 48,
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: "center", // Asegura que el texto esté centrado
  },
  listenersLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    letterSpacing: 1,
  },

  rankingCircle: {
    width: 80, // Hacer el círculo más pequeño
    height: 80, // Hacer el círculo más pequeño
    borderRadius: 50, // Mitad del ancho/alto para que sea un círculo
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
    position: "absolute", // Posicionarlo de forma flotante
    top: 300, // Margen desde la parte superior
    right: 20, // Margen desde el borde derecho
  },
  rankingNumber: {
    fontSize: 18, // Ajustar el tamaño del número
    color: "#fff",
  },
  rankingText: {
    fontSize: 10, // Ajustar el tamaño del texto
    color: "#fff",
  },

  // Biografía
  bioContainer: {
    marginBottom: 30,
  },
  bioText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    lineHeight: 24,
  },

  // Redes sociales
  socialContainer: {
    marginBottom: 20,
  },
  socialTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  socialItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 8,
    marginBottom: 8,
  },
  socialText: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 12,
  },

  // Empty section
  emptyContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    marginHorizontal: 0,
    marginBottom: 24,
    padding: 24,
  },
  emptyContent: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 120,
  },
  emptyTitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    textAlign: "center",
    marginBottom: 8,
    fontWeight: "600",
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  addInfoButton: {
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: COLORS.secondary,
    borderRadius: 20,
  },
  addInfoButtonText: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "600",
  },
});
