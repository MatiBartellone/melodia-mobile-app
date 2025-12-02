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
import { Skeleton } from "moti/skeleton";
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
        <View style={styles.image}>
          <Skeleton
            colorMode="dark"
            height="100%"
            width="100%"
            radius={0}
            backgroundColor="rgba(255,255,255,0.08)"
          />
        </View>
        <View style={styles.textContainer}>
          <View style={{ marginBottom: 4 }}>
            <Skeleton
              colorMode="dark"
              width="80%"
              height={13}
              radius={4}
              backgroundColor="rgba(255,255,255,0.08)"
            />
          </View>
          <Skeleton
            colorMode="dark"
            width="50%"
            height={11}
            radius={4}
            backgroundColor="rgba(255,255,255,0.05)"
          />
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
        <AppText weight="medium" style={styles.title} numberOfLines={2}>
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
    borderRadius: 6,
    overflow: 'hidden',
    height: 52,
    marginBottom: 8,
  },
  image: {
    width: 52,
    height: 52,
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
