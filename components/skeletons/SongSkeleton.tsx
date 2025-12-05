import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated } from "react-native";
import { COLORS } from "@/constants/colors";

export default function SongSkeleton() {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Index placeholder */}
      <View style={styles.indexPlaceholder} />

      {/* Cover placeholder */}
      <Animated.View style={[styles.coverPlaceholder, { opacity }]} />

      {/* Info placeholder */}
      <View style={styles.infoContainer}>
        <Animated.View style={[styles.titlePlaceholder, { opacity }]} />
        <Animated.View style={[styles.subtitlePlaceholder, { opacity }]} />
      </View>

      {/* More button placeholder */}
      <View style={styles.morePlaceholder} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    width: "100%",
  },
  indexPlaceholder: {
    width: 20,
    height: 14,
    backgroundColor: "transparent", // Invisible but takes space
    marginRight: 12,
  },
  coverPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 4,
    backgroundColor: "#2A2A2A",
    marginRight: 12,
  },
  infoContainer: {
    flex: 1,
    justifyContent: "center",
  },
  titlePlaceholder: {
    width: "60%",
    height: 16,
    backgroundColor: "#2A2A2A",
    borderRadius: 4,
    marginBottom: 6,
  },
  subtitlePlaceholder: {
    width: "40%",
    height: 12,
    backgroundColor: "#2A2A2A",
    borderRadius: 4,
  },
  morePlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#2A2A2A",
    marginLeft: 16,
  },
});
