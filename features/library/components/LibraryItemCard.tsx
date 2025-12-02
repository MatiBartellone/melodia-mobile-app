import React from "react";
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import AppText from "@/components/AppText";
import { LibraryItem } from "../types";
import { COLORS } from "@/constants/colors";
import { MusicalNoteIcon } from "@/utils/icons";
import { Skeleton } from "moti/skeleton";

interface LibraryItemCardProps {
  item: LibraryItem;
  onPress: (item: LibraryItem) => void;
}

const LibraryItemCard: React.FC<LibraryItemCardProps> = ({ item, onPress }) => {
  // Skeleton mientras carga
  if (item.isLoading) {
    return (
      <View style={styles.card}>
        <View style={styles.imageContainer}>
          <Skeleton
            colorMode="dark"
            radius={0}
            backgroundColor="rgba(255,255,255,0.08)"
            width="100%"
            height={120} // valor en px o "100%" si está dentro de un contenedor con altura definida
          />
        </View>
        <View style={styles.info}>
          <Skeleton
            colorMode="dark"
            width="50%"
            height={14}
            radius={4}
            backgroundColor="rgba(255,255,255,0.08)"
          />
          <View style={{ height: 6 }} />
          <Skeleton
            colorMode="dark"
            width="50%"
            height={12}
            radius={4}
            backgroundColor="rgba(255,255,255,0.05)"
          />
        </View>
      </View>
    );
  }

  // Construir texto de subtítulo: "Tipo · Creador"
  let subtitleText = '';
  if (item.type === 'playlist') {
    subtitleText = 'Playlist';
    if (item.creator) {
      subtitleText += ` · ${item.creator}`;
    }
  } else if (item.type === 'collection') {
    // Para colecciones, el tipo está en subtitle (Album, EP, etc.)
    const collectionType = item.subtitle || 'Colección';
    subtitleText = collectionType;
    if (item.creator) {
      subtitleText += ` · ${item.creator}`;
    }
  }

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(item)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <MusicalNoteIcon color={COLORS.textSecondary} size={32} />
          </View>
        )}
        {item.isScheduled && (
          <View style={styles.scheduledBadge}>
            <AppText style={styles.scheduledBadgeText}>📅 Próximamente</AppText>
          </View>
        )}
      </View>
      <View style={styles.info}>
        <AppText weight="medium" style={styles.title} numberOfLines={2}>
          {item.title || "Sin título"}
        </AppText>
        {subtitleText ? (
          <AppText style={styles.subtitle} numberOfLines={1}>
            {subtitleText}
          </AppText>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    marginBottom: 20,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: COLORS.surface,
  },
  placeholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  scheduledBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    right: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  scheduledBadgeText: {
    fontSize: 10,
    color: COLORS.textPrimary,
    textAlign: 'center',
    fontWeight: '600',
  },
  info: {
    marginTop: 8,
  },
  title: {
    fontSize: 13,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});

export default LibraryItemCard;
