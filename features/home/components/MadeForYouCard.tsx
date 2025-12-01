import React from "react";
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import AppText from "@/components/AppText";
import { MusicalNoteIcon } from "@/utils/icons";
import { COLORS } from "@/constants/colors";
import { Skeleton } from "moti/skeleton";
import { HomeCard as HomeCardType } from "../types";

interface MadeForYouCardProps {
  card: HomeCardType;
  onPress: (card: HomeCardType) => void;
}

const MadeForYouCard: React.FC<MadeForYouCardProps> = ({ card, onPress }) => {
  const isSkeleton = (!card.imageUrl || card.imageUrl === "") && (!card.title || card.title === "");

  if (isSkeleton) {
    return (
      <View style={styles.container}>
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
      style={styles.container}
      onPress={() => onPress(card)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        {card.imageUrl ? (
          <Image source={{ uri: card.imageUrl }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <MusicalNoteIcon color={COLORS.textSecondary} size={28} />
          </View>
        )}
      </View>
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
    marginRight: 16,
  },
  imageContainer: {
    position: "relative",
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
});

export default MadeForYouCard;
