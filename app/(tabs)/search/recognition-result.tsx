import React, { useEffect, useState } from "react";
import { View, StyleSheet, Image, ScrollView, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import catalogService from "@/services/catalogService";
import { SearchItem } from "@/features/search";

export default function RecognitionResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const player = usePlayerManager();
  
  const title = params.title as string;
  const artist = params.artist as string;
  const album = params.album as string;
  const internalMatchJson = params.internalMatch as string;
  
  const [internalMatch, setInternalMatch] = useState<SearchItem | null>(null);

  useEffect(() => {
    if (internalMatchJson) {
      try {
        setInternalMatch(JSON.parse(internalMatchJson));
      } catch (e) {
        console.error("Failed to parse internal match", e);
      }
    }
  }, [internalMatchJson]);

  const handlePlay = async () => {
    if (internalMatch && player.isReady) {
      await player.playSongById(internalMatch.id, "recognition");
    }
  };

  const handleViewAlbum = async () => {
    if (!internalMatch) return;

    // If it's a song, try to find collection_id
    let collectionId = internalMatch.metadata?.collection_id;

    if (!collectionId) {
        // Fetch song details to get collection_id
        try {
            const songDetails = await catalogService.getSongById(internalMatch.id);
            if (songDetails && songDetails.collection_id) {
                collectionId = songDetails.collection_id;
            }
        } catch (error) {
            console.error("Error fetching song details", error);
        }
    }

    if (collectionId) {
        router.push(`/(tabs)/collection/${collectionId}` as any);
    } else {
        console.warn("Could not find collection_id for song");
        // Fallback: maybe navigate to artist?
        // router.push(`/(tabs-alt)/user/${internalMatch.artists[0].id}`);
    }
  };

  return (
    <View style={styles.container}>
      {/* Background Gradient */}
      <LinearGradient
        colors={[COLORS.primary, COLORS.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <HeaderAlt title="Resultado" transparent />

      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Hero Section - API Data (Smaller) */}
        <View style={styles.hero}>
          <AppText style={styles.label} weight="bold">Canción Identificada</AppText>
          <AppText style={styles.title} weight="bold" numberOfLines={2}>{title}</AppText>
          <AppText style={styles.artist} weight="medium">{artist}</AppText>
        </View>

        {/* Action Section - Internal Match (Prominent) */}
        <View style={styles.actions}>
            {internalMatch ? (
                <View style={styles.matchContainer}>
                    <View style={styles.divider} />
                    <AppText style={styles.matchLabel} weight="bold">Resultado más cercano en Melodia</AppText>

                    <View style={styles.matchCard}>
                        {internalMatch.image ? (
                            <Image source={{ uri: internalMatch.image }} style={styles.matchCover} />
                        ) : (
                            <View style={[styles.matchCover, styles.placeholderMatchCover]}>
                                <Feather name="disc" size={40} color="#ccc" />
                            </View>
                        )}
                        <View style={styles.matchInfo}>
                            <AppText style={styles.matchTitle} numberOfLines={2} weight="bold">{internalMatch.title}</AppText>
                            <AppText style={styles.matchSubtitle} numberOfLines={1}>{internalMatch.subtitle}</AppText>
                            <View style={styles.matchBadge}>
                                <Feather name="check-circle" size={12} color={COLORS.melodiaSecondary || COLORS.secondary} />
                                <AppText style={styles.matchBadgeText}>Disponible</AppText>
                            </View>
                        </View>
                    </View>
                    
                    <TouchableOpacity style={styles.playButton} onPress={handlePlay}>
                        <Feather name="play" size={28} color="#fff" />
                        <AppText style={styles.playButtonText} weight="bold">Reproducir</AppText>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.secondaryButton}
                        onPress={handleViewAlbum}
                    >
                        <AppText style={styles.secondaryButtonText}>Ver Colección</AppText>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.noMatchContainer}>
                    <View style={styles.divider} />
                    <AppText style={styles.matchLabel} weight="bold">Resultado en Melodia</AppText>
                    <Feather name="alert-circle" size={48} color="#aaa" style={{ marginTop: 20 }} />
                    <AppText style={styles.noMatchTitle} weight="bold">No disponible</AppText>
                    <AppText style={styles.noMatchText}>
                        No encontramos resultados cercanos en nuestro catálogo.
                    </AppText>
                </View>
            )}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 24,
    alignItems: "center",
  },
  hero: {
    alignItems: "center",
    marginBottom: 20,
    width: "100%",
    opacity: 0.8,
  },
  label: {
    color: COLORS.melodiaSecondary || COLORS.secondary,
    fontSize: 12,
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  title: {
    fontSize: 20,
    color: COLORS.textPrimary,
    textAlign: "center",
    marginBottom: 4,
  },
  artist: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 2,
  },
  album: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  actions: {
      width: "100%",
      alignItems: "center",
      flex: 1,
  },
  matchContainer: {
      width: "100%",
      alignItems: "center",
      gap: 16,
  },
  divider: {
      height: 1,
      width: "100%",
      backgroundColor: "rgba(255,255,255,0.1)",
      marginVertical: 20,
  },
  matchLabel: {
      color: COLORS.melodiaSecondary || COLORS.secondary,
      fontSize: 16,
      marginBottom: 12,
      alignSelf: "flex-start",
      fontWeight: "bold",
  },
  matchCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "rgba(255,255,255,0.05)",
      borderRadius: 16,
      padding: 16,
      width: "100%",
      marginBottom: 24,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.1)",
  },
  matchCover: {
      width: 80,
      height: 80,
      borderRadius: 8,
      backgroundColor: "#444",
  },
  placeholderMatchCover: {
      justifyContent: "center",
      alignItems: "center",
  },
  matchInfo: {
      flex: 1,
      marginLeft: 16,
      justifyContent: "center",
  },
  matchTitle: {
      color: COLORS.textPrimary,
      fontSize: 18,
      marginBottom: 4,
  },
  matchSubtitle: {
      color: COLORS.textSecondary,
      fontSize: 16,
      marginBottom: 8,
  },
  matchBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
  },
  matchBadgeText: {
      color: COLORS.melodiaSecondary || COLORS.secondary,
      fontSize: 12,
      fontWeight: "bold",
  },
  playButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: COLORS.secondary,
      width: "80%",
      paddingVertical: 18,
      borderRadius: 100,
      gap: 12,
      shadowColor: COLORS.secondary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
  },
  playButtonText: {
      color: "#fff",
      fontSize: 20,
  },
  secondaryButton: {
      paddingVertical: 16,
  },
  secondaryButtonText: {
      color: COLORS.textSecondary,
      fontSize: 16,
  },
  noMatchContainer: {
      alignItems: "center",
      width: "100%",
  },
  noMatchTitle: {
      color: COLORS.textPrimary,
      fontSize: 18,
      marginTop: 16,
      marginBottom: 8,
  },
  noMatchText: {
      color: COLORS.textSecondary,
      textAlign: "center",
      lineHeight: 22,
  },
});
