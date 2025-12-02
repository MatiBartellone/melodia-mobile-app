import React from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import BreathingCircle from "@/components/ui/BreathingCircle";
import { Feather } from "@expo/vector-icons";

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
        <View style={styles.content}>
          <View style={styles.textContainer}>
            <View style={styles.titleRow}>
              <Feather name="mic" size={24} color="#fff" />
              <AppText weight="bold" style={styles.title}>
                Cover AI
              </AppText>
            </View>
            <AppText style={styles.subtitle}>
              Crea versiones únicas de tus canciones favoritas
            </AppText>
          </View>
          
          <View style={styles.circleContainer}>
            <BreathingCircle size={80} color="#fff" />
          </View>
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
    minHeight: 140,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
  },
  textContainer: {
    flex: 1,
    marginRight: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    color: "#fff",
    marginLeft: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.85)",
    lineHeight: 20,
  },
  circleContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
});
