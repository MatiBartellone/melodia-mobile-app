import React from "react";
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
} from "react-native";
import AppText from "@/components/AppText";
import { FavoriteIcon, MusicalNoteIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import { Skeleton } from "moti/skeleton";
import { HomeCard as HomeCardType } from "../types";

interface HomeCardProps {
  card: HomeCardType;
  onPress: (card: HomeCardType) => void;
  style?: StyleProp<ViewStyle>;
}

const HomeCard: React.FC<HomeCardProps> = ({ card, onPress, style }) => {
  const isSkeleton = (!card.imageUrl || card.imageUrl === "") && (!card.title || card.title === "") && !card.likedSongsPlaylist;

  if (isSkeleton) {
    return (
      <View style={[styles.container, style]}>
        <Skeleton
          colorMode="dark"
          height={140}
          width={140}
          radius={10}
          backgroundColor="rgba(255,255,255,0.08)"
        />
        <View style={styles.textContainer}>
          <Skeleton
            colorMode="dark"
            width={120}
            height={14}
            radius={4}
            backgroundColor="rgba(255,255,255,0.08)"
          />
          <View style={{ height: 6 }} />
          <Skeleton
            colorMode="dark"
            width={80}
            height={12}
            radius={4}
            backgroundColor="rgba(255,255,255,0.05)"
          />
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.container, style]}
      onPress={() => onPress(card)}
      activeOpacity={0.8}
    >
      {card.imageUrl ? (
        <Image source={{ uri: card.imageUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.placeholder]}
        >
          {card.likedSongsPlaylist ? (
            <FavoriteIcon color={COLORS.melodiaPrimary || "#7b48d2"} size={56} />
          ) : (
            <MusicalNoteIcon color={COLORS.textSecondary} size={28} />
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
    width: 140,
    marginRight: 12,
  },
  image: {
    width: 140,
    height: 140,
    borderRadius: 10,
    backgroundColor: COLORS.placeholderBackground,
  },
  skeletonBlock: {
    backgroundColor: COLORS.surface,
  },
  placeholder: {
    backgroundColor: COLORS.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  textContainer: {
    marginTop: 8,
  },
  title: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.placeholderBackground,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});

export default HomeCard;
