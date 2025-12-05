import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { Skeleton } from "moti/skeleton";
import { COLORS } from "@/constants/colors";
import { HomeCard as HomeCardType } from "../types";
import CompactCountdown from "./CompactCountdown";

const CARD_WIDTH = 140; // Mismo tamaño que HomeCard

interface Props {
  card: HomeCardType;
  onPress: (card: HomeCardType) => void;
  onCountdownEnd?: () => void;
}

const UpcomingReleaseCard: React.FC<Props> = ({ card, onPress, onCountdownEnd }) => {
  const handlePress = () => {
    onPress(card);
  };

  const isSkeleton = (!card.imageUrl || card.imageUrl === "") && (!card.title || card.title === "");
  
  if (isSkeleton) {
    return (
      <View style={styles.container}>
        <View style={styles.imageContainer}>
          <Skeleton
            colorMode="dark"
            height={140}
            width={140}
            radius={8}
            backgroundColor="rgba(255,255,255,0.08)"
          />
        </View>
        
        <View style={styles.textContainer}>
          <Skeleton
            colorMode="dark"
            width={120}
            height={14}
            radius={4}
            backgroundColor="rgba(255,255,255,0.08)"
          />
          <View style={{ height: 4 }} />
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
    <TouchableOpacity style={styles.container} onPress={handlePress}>
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: card.imageUrl }}
          style={styles.image}
          contentFit="cover"
          placeholder="/placeholder-album.png"
        />
        
        {/* Reloj de cuenta regresiva en la esquina superior derecha */}
        {card.scheduled_date && (
          <View style={styles.countdownContainer}>
            <CompactCountdown 
              targetDate={card.scheduled_date} 
              onFinish={onCountdownEnd}
            />
          </View>
        )}
      </View>

      <View style={styles.textContainer}>
        <Text style={styles.title} numberOfLines={2}>
          {card.title}
        </Text>
        {card.subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>
            {card.subtitle}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    marginRight: 16,
  },
  imageContainer: {
    width: CARD_WIDTH,
    height: CARD_WIDTH,
    position: 'relative',
  },
  image: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
    backgroundColor: COLORS.cardBackground,
  },
  countdownContainer: {
    position: 'absolute',
    top: 6,
    right: 6,
    zIndex: 1,
  },
  textContainer: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 4,
    lineHeight: 18,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  // Estilos para el esqueleto
  imagePlaceholder: {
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

export default UpcomingReleaseCard;