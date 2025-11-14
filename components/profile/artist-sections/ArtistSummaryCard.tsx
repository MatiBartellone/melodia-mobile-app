import React, { useState } from "react";
import { View, StyleSheet, TouchableOpacity, Image } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { router } from "expo-router";
import FollowButton from "@/components/buttons/FollowButton";
import { is } from "date-fns/locale";

interface ArtistSummaryCardProps {
  user: {
    username: string;
    bio?: string;
    monthly_listeners?: number;
    photos?: string[];
    isFollowing?: boolean;
    id?: number | string;
  };
  isOwnProfile: boolean;
  onSeeMorePress?: () => void;
  artistRanking: number | undefined;
  onFollowPress: () => void;
}

export default function ArtistSummaryCard({
  user,
  isOwnProfile,
  onSeeMorePress,
  artistRanking,
  onFollowPress,
}: ArtistSummaryCardProps & { artistRanking?: number }) {
  const monthlyListeners = user.monthly_listeners || 0;
  const bio = user.bio || "";
  const firstPhoto =
    user.photos && user.photos.length > 0 ? user.photos[0] : null;

  const handleActionPress = () => {
    if (isOwnProfile) {
      router.push("/(tabs-alt)/settings/profile?from=profile");
    } else {
      console.log("Seguir usuario");
    }
  };

  const [processingIds, setProcessingIds] = useState<string[]>([]);

  const toggleProcessing = (id: string, on: boolean) => {
    setProcessingIds(prev => on ? Array.from(new Set([...prev, id])) : prev.filter(x => x !== id));
  };
  

  if (!firstPhoto && !bio) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyContent}>
          <AppText style={styles.emptyTitle}>
            {isOwnProfile
              ? "Agrega información sobre ti"
              : `${user.username} no ha agregado información aún`}
          </AppText>
          <AppText style={styles.emptySubtitle}>
            {isOwnProfile
              ? "Comparte tu biografía y fotos para que tus fans te conozcan mejor"
              : "Vuelve más tarde para ver si hay nueva información disponible"}
          </AppText>
          {isOwnProfile && (
            <TouchableOpacity
              style={styles.addInfoButton}
              onPress={handleActionPress}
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

  const getTruncatedBio = (text: string, maxLength: number = 100) => {
    if (text.length <= maxLength) {
      return { text, isTruncated: false };
    }

    // Buscar el último espacio antes del límite para no cortar palabras
    const truncateIndex = text.lastIndexOf(" ", maxLength);
    const finalIndex = truncateIndex > 0 ? truncateIndex : maxLength;

    return {
      text: text.substring(0, finalIndex),
      isTruncated: true,
    };
  };

  const { text: displayBio, isTruncated } = getTruncatedBio(bio);
  const hasBio = bio.length > 0;

  return (
    <View style={styles.container}>
      {/* Imagen principal (60% del alto) */}
      <View style={styles.imageContainer}>
        {firstPhoto ? (
          <Image source={{ uri: firstPhoto }} style={styles.artistImage} />
        ) : (
          <View style={styles.placeholderImage} />
        )}
      </View>

      {/* Información del artista (40% del alto) */}
      <View
        style={[
          styles.infoContainer,
          // Ajustar altura según contenido
          !firstPhoto && styles.infoContainerNoImage,
          !hasBio && styles.infoContainerNoBio,
          !firstPhoto && !hasBio && styles.infoContainerMinimal,
        ]}
      >
        {/* Fila superior: Nombre y botón */}
        <View style={styles.topRow}>
          <View style={styles.artistInfo}>
            {artistRanking && artistRanking > 0 && (
              <AppText style={styles.artistRanking}>
                N° {artistRanking} en el mundo
              </AppText>
            )}
            <AppText weight="bold" style={styles.artistName}>
              {user.username}
            </AppText>
            <AppText style={styles.monthlyListeners}>
              {monthlyListeners.toLocaleString()} oyentes mensuales
            </AppText>
          </View>

          <FollowButton
            isOwnProfile={isOwnProfile}
            isFollowing={!!user.isFollowing}
            onPress={onFollowPress}
          />
        </View>

        {/* Biografía */}
        {hasBio && (
          <View style={styles.bioContainer}>
            <AppText style={styles.bioText}>
              {displayBio}
              {isTruncated && (
                <>
                  <AppText> ...</AppText>
                  <AppText weight="bold" onPress={onSeeMorePress} style={{color: COLORS.textPrimary}}>
                    ver más
                  </AppText>
                </>
              )}
            </AppText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    overflow: "hidden",
    marginHorizontal: 0,
    marginBottom: 24,
  },

  // Estado vacío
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

  // Imagen (60% del alto cuando hay contenido completo)
  imageContainer: {
    height: 180,
    width: "100%",
  },
  artistImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  placeholderImage: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.secondary,
  },

  // Información - altura dinámica
  infoContainer: {
    padding: 16,
    justifyContent: "space-between",
    minHeight: 80, // Altura mínima para nombre y botón
  },
  // Sin imagen: más espacio para info
  infoContainerNoImage: {
    minHeight: 100,
  },
  // Sin biografía: menos altura
  infoContainerNoBio: {
    minHeight: 80,
    justifyContent: "center",
  },
  // Sin imagen ni biografía: altura mínima
  infoContainerMinimal: {
    minHeight: 80,
    justifyContent: "center",
  },

  // Fila superior
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  artistInfo: {
    flex: 1,
    marginRight: 12,
  },
  artistRanking: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.9)",
    marginBottom: 4,
  },
  artistName: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  monthlyListeners: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.9)",
  },

  // Botón de acción
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
  },
  actionButtonText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },

  // Biografía
  bioContainer: {
    marginTop: 12,
  },
  bioText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  seeMoreText: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: "600",
  },
});
