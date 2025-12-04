import { View, StyleSheet, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import BreathingCircleHalf from "@/components/ui/BreathingCircleHalf";
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';

export default function CoverAICard() {
  const handlePress = () => {
    router.push("/(tabs)/cover-ai");
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.9}>
      <LinearGradient
        colors={[COLORS.secondary, COLORS.primary, "#1a1a2e"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {/* Texto abajo */}
        <View style={styles.textContainer}>
          {/* Círculo encima del texto */}
          <View style={styles.circleWrapperAbove}>
            <BreathingCircleHalf size={220} color="#fff" />
          </View>

          <View style={styles.titleRow}>
            <FontAwesome6 name="wand-magic-sparkles" size={20} color="white" />
            <AppText weight="bold" style={styles.title}>
              Cover AI
            </AppText>
          </View>

          <AppText style={styles.subtitle}>
            Crea versiones únicas de tus canciones favoritas
          </AppText>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 16,
    overflow: "hidden",
    minHeight: 180,
    position: "relative",
  },

  textContainer: {
    width: "100%",
    marginTop: "auto",
    padding: 20,
    position: "relative",
  },

  circleWrapperAbove: {
    position: "absolute",
    top: -70,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    marginTop: 18,
  },

  title: {
    fontSize: 26,
    color: "#fff",
    marginLeft: 8,
  },

  subtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.85)",
    lineHeight: 20,
  },
});
