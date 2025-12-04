import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated } from "react-native";
import { COLORS } from "@/constants/colors";

export default function AlbumSkeleton() {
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
      {/* Cover placeholder */}
      <Animated.View style={[styles.coverPlaceholder, { opacity }]} />

      {/* Info placeholder */}
      <View style={styles.infoContainer}>
        <Animated.View style={[styles.titlePlaceholder, { opacity }]} />
        <View style={styles.detailsRow}>
          <Animated.View style={[styles.typePlaceholder, { opacity }]} />
          <Animated.View style={[styles.yearPlaceholder, { opacity }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    width: "100%",
  },
  coverPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 4,
    backgroundColor: "#2A2A2A",
    marginRight: 12,
  },
  infoContainer: {
    flex: 1,
    justifyContent: "center",
  },
  titlePlaceholder: {
    width: "70%",
    height: 16,
    backgroundColor: "#2A2A2A",
    borderRadius: 4,
    marginBottom: 8,
  },
  detailsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  typePlaceholder: {
    width: 40,
    height: 12,
    backgroundColor: "#2A2A2A",
    borderRadius: 4,
    marginRight: 8,
  },
  yearPlaceholder: {
    width: 30,
    height: 12,
    backgroundColor: "#2A2A2A",
    borderRadius: 4,
  },
});
