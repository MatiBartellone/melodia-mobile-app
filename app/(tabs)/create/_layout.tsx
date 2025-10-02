import React from "react";
import { View, StyleSheet } from "react-native";
import { Slot } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/colors";

export default function CreateLightLayout() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      {/* Degradado visual que queda debajo del header global.
          Height se ajusta para dar presencia visual sin tapar el header. */}
      <LinearGradient
        colors={[COLORS.tertiary ?? "#0f0f0f", "#050505"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.topBackground, { paddingTop: insets.top }]}
      >
        {/* No title ni botones aquí — dejamos el header global visible */}
      </LinearGradient>

      {/* Slot para las pantallas hijas */}
      <View style={styles.content}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  topBackground: {
    // altura suficiente para que se vea la "cabecera" debajo de la barra global
    height: 92,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  content: {
    flex: 1,
    padding: 16,
  },
});
