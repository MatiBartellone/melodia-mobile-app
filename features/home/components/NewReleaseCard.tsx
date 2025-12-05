import React, { useState, useEffect } from "react";
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
  ActivityIndicator,
} from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import { Skeleton } from "moti/skeleton";
import { HomeCard as HomeCardType } from "../types";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { usePlayerManager } from "@/hooks/usePlayerManager";
import { handlePlayPauseForQueue } from "@/utils/playback-helpers";
import { useLibraryContext } from "@/context/library-context";

interface NewReleaseCardProps {
  card: HomeCardType;
  onPress: (card: HomeCardType) => void;
  style?: StyleProp<ViewStyle>;
  onToast?: (message: string) => void;
}

const NewReleaseCard: React.FC<NewReleaseCardProps> = ({ card, onPress, style, onToast }) => {
  const player = usePlayerManager();
  const { isReady } = player;
  const [isLoadingPlay, setIsLoadingPlay] = useState(false);
  const [isLoadingAdd, setIsLoadingAdd] = useState(false);

  const isSkeleton = (!card.imageUrl || card.imageUrl === "") && (!card.title || card.title === "");

  const { isInLibrary, addToLibrary, removeFromLibrary } = useLibraryContext();

  const inLibrary = card.collection_id ? isInLibrary(card.collection_id) : false;

  const handlePlayPress = async () => {
    if (!card.collection_id) {
      console.warn("NewReleaseCard: No collection_id for play");
      return;
    }

    if (!isReady) {
      console.warn("NewReleaseCard: PlayerManager not ready");
      return;
    }

    try {
      setIsLoadingPlay(true);
      console.log(`NewReleaseCard: Toggling play for new release ${card.collection_id}`);
      await handlePlayPauseForQueue(
        player,
        Array.isArray(card.songsIds) ? card.songsIds : [],
        false,
        card.title
      );
      console.log("NewReleaseCard: Playback started");
    } catch (error) {
      console.error("NewReleaseCard: Error playing collection", error);
    } finally {
      setIsLoadingPlay(false);
    }
  };

  const handleAddPress = async () => {
    if (!card.collection_id) {
      console.warn("NewReleaseCard: No collection_id for add");
      return;
    }

    if (isLoadingAdd) {
      return;
    }

    try {
      setIsLoadingAdd(true);

      if (inLibrary) {
        await removeFromLibrary(card.collection_id);
        onToast?.("Colección eliminada de tu biblioteca");
        console.log(`NewReleaseCard: Removed ${card.collection_id} from library`);
      } else {
        await addToLibrary(card.collection_id);
        onToast?.("Colección agregada a tu biblioteca");
        console.log(`NewReleaseCard: Added ${card.collection_id} to library`);
      }
    } catch (error) {
      console.error("NewReleaseCard: Error toggling library status", error);
      onToast?.("Error al actualizar la biblioteca");
    } finally {
      setIsLoadingAdd(false);
    }
  };

  if (isSkeleton) {
    return (
      <View style={[styles.container, style]}>
        {/* Contenedor horizontal: imagen + botones */}
        <View style={styles.cardContent}>
          {/* Imagen esqueleto */}
          <View style={styles.image}>
            <Skeleton colorMode="light" height="100%" width="100%" radius={10}>
              <View style={styles.imagePlaceholder} />
            </Skeleton>
          </View>

          {/* Esqueleto de botones */}
          <View style={styles.buttonsContainer}>
            <View style={styles.button}>
              <Skeleton colorMode="light" height="100%" width="100%" radius={16}>
                <View style={styles.buttonPlaceholder} />
              </Skeleton>
            </View>
            <View style={styles.button}>
              <Skeleton colorMode="light" height="100%" width="100%" radius={16}>
                <View style={styles.buttonPlaceholder} />
              </Skeleton>
            </View>
          </View>
        </View>

        {/* Esqueleto de texto */}
        <View style={styles.textContainer}>
          <Skeleton colorMode="light" height={14} width="100%" radius={4}>
            <View style={styles.textPlaceholder} />
          </Skeleton>
          <View style={{ marginTop: 4 }}>
            <Skeleton colorMode="light" height={12} width="70%" radius={4}>
              <View style={styles.textPlaceholder} />
            </Skeleton>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {/* Contenedor horizontal: imagen + botones */}
      <View style={styles.cardContent}>
        {/* Imagen con TouchableOpacity */}
        <TouchableOpacity
          onPress={() => onPress(card)}
          activeOpacity={0.8}
        >
          {card.imageUrl ? (
            <Image source={{ uri: card.imageUrl }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.placeholder]}>
              <MusicalNoteIcon color={COLORS.textSecondary} size={28} />
            </View>
          )}
        </TouchableOpacity>

        {/* Botones al lado derecho de la imagen */}
        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.playButton]}
            onPress={handlePlayPress}
            activeOpacity={0.8}
            disabled={isLoadingPlay || !isReady}
          >
            {isLoadingPlay ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <MaterialCommunityIcons name="play" size={20} color="#fff" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              inLibrary ? styles.addButtonActive : styles.addButton
            ]}
            onPress={handleAddPress}
            activeOpacity={0.8}
            disabled={isLoadingAdd}
          >
            {isLoadingAdd ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Feather
                name={inLibrary ? "check" : "plus"}
                size={16}
                color="#fff"
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Información debajo */}
      <TouchableOpacity
        onPress={() => onPress(card)}
        activeOpacity={0.8}
      >
        <View style={styles.textContainer}>
          <AppText weight="bold" style={styles.title} numberOfLines={2}>
            {card.title || " "}
          </AppText>
          {card.subtitle ? (
            <AppText style={styles.subtitle} numberOfLines={1}>
              {card.subtitle}
            </AppText>
          ) : null}
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 205,
    marginRight: 12,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  image: {
    width: 140,
    height: 140,
    borderRadius: 10,
    backgroundColor: COLORS.placeholderBackground,
  },
  placeholder: {
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonsContainer: {
    flexDirection: "column",
    justifyContent: "center",
    gap: 8,
  },
  button: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  playButton: {
    backgroundColor: COLORS.melodiaPrimary || "#7b48d2",
    borderColor: COLORS.melodiaPrimary ? COLORS.melodiaPrimary : "rgba(255, 255, 255, 0.3)"
  },
  addButton: {
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
  addButtonActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  textContainer: {
    marginTop: 8,
  },
  title: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  // Estilos para el esqueleto
  imagePlaceholder: {
    backgroundColor: COLORS.cardBackground,
    width: '100%',
    height: '100%',
  },
  buttonPlaceholder: {
    backgroundColor: COLORS.cardBackground,
    width: '100%',
    height: '100%',
  },
  textPlaceholder: {
    backgroundColor: COLORS.cardBackground,
    width: '100%',
    height: '100%',
  },
});

export default NewReleaseCard;
