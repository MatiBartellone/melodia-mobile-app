import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Image } from "expo-image";
import { COLORS } from "@/constants/colors";
import { HomeCard as HomeCardType } from "../types";
import CompactCountdown from "./CompactCountdown";

const CARD_WIDTH = 140; // Mismo tamaño que HomeCard

interface Props {
  card: HomeCardType;
  onPress: (card: HomeCardType) => void;
}

const UpcomingReleaseCard: React.FC<Props> = ({ card, onPress }) => {
  const handlePress = () => {
    onPress(card);
  };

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
            <CompactCountdown targetDate={card.scheduled_date} />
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
});

export default UpcomingReleaseCard;