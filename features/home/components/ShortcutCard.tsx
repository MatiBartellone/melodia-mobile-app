import React from "react";
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import AppText from "@/components/AppText";
import { FavoriteIcon, MusicalNoteIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import { HomeCard as HomeCardType } from "../types";

interface ShortcutCardProps {
  card: HomeCardType;
  onPress: (card: HomeCardType) => void;
}

const ShortcutCard: React.FC<ShortcutCardProps> = ({ card, onPress }) => {
  const isSkeleton = !card.imageUrl && !card.title && !card.likedSongsPlaylist;

  if (isSkeleton) {
    return (
      <View style={styles.container}>
        <View style={[styles.image, styles.skeletonBlock]} />
        <View style={styles.textContainer}>
          <View style={[styles.skeletonLine, { width: '80%' }]} />
          <View style={[styles.skeletonLine, { width: '50%', marginTop: 4 }]} />
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress(card)}
      activeOpacity={0.8}
    >
      {card.imageUrl ? (
        <Image source={{ uri: card.imageUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          {card.likedSongsPlaylist ? (
            <FavoriteIcon color={COLORS.melodiaPrimary || "#7b48d2"} size={40} />
          ) : (
            <MusicalNoteIcon color={COLORS.textSecondary} size={24} />
          )}
        </View>
      )}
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
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    overflow: 'hidden',
    height: 64,
    marginBottom: 8,
  },
  image: {
    width: 64,
    height: 64,
    backgroundColor: COLORS.placeholderBackground,
  },
  skeletonBlock: {
    backgroundColor: COLORS.background,
  },
  placeholder: {
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
  },
  textContainer: {
    flex: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  title: {
    fontSize: 13,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  skeletonLine: {
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.placeholderBackground,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});

export default ShortcutCard;
