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

interface LibraryItemCardProps {
  item: LibraryItem;
  onPress: (item: LibraryItem) => void;
}

const LibraryItemCard: React.FC<LibraryItemCardProps> = ({ item, onPress }) => {
  // Skeleton mientras carga
  if (item.isLoading) {
    return (
      <View style={styles.card}>
        <View style={[styles.image, styles.skeletonImage]} />
        <View style={styles.info}>
          <View style={[styles.skeletonLine, { width: '70%', height: 14 }]} />
          <View style={[styles.skeletonLine, { width: '50%', height: 12, marginTop: 6 }]} />
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(item)}
      activeOpacity={0.8}
    >
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <MusicalNoteIcon color={COLORS.textSecondary} size={28} />
        </View>
      )}
      <View style={styles.info}>
        <AppText weight="bold" style={styles.title} numberOfLines={1}>
          {item.title || "Sin título"}
        </AppText>
        {item.subtitle ? (
          <AppText style={styles.subtitle} numberOfLines={1}>
            {item.subtitle}
          </AppText>
        ) : null}
        {/* Badges opcionales según el tipo */}
        {item.type === "collection" && (
          <View style={styles.badgeContainer}>
            <View style={[styles.badge, styles.collectionBadge]}>
              <AppText style={[styles.badgeText, styles.collectionBadgeText]}>Colección</AppText>
            </View>
          </View>
        )}
        {item.type === "playlist" && typeof item.isPublic === "boolean" && (
          <View style={styles.badgeContainer}>
            <View
              style={[
                styles.badge,
                item.isPublic ? styles.publicBadge : styles.privateBadge,
              ]}
            >
              <AppText
                style={[
                  styles.badgeText,
                  item.isPublic ? styles.publicBadgeText : styles.privateBadgeText,
                ]}
              >
                {item.isPublic ? "Playlist pública" : "Playlist privada"}
              </AppText>
            </View>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    padding: 12,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
  },
  skeletonImage: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  placeholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  skeletonLine: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 4,
  },
  badgeContainer: {
    marginTop: 6,
  },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "600",
  },
  collectionBadge: {
    backgroundColor: "rgba(128, 71, 227, 0.2)",
  },
  collectionBadgeText: {
    color: COLORS.melodiaPrimary ?? COLORS.accent,
  },
  publicBadge: {
    backgroundColor: "rgba(75, 181, 67, 0.2)", // success
  },
  publicBadgeText: {
    color: COLORS.success,
  },
  privateBadge: {
    backgroundColor: "rgba(154, 154, 154, 0.2)", // neutral
  },
  privateBadgeText: {
    color: COLORS.neutral,
  },
});

export default LibraryItemCard;
