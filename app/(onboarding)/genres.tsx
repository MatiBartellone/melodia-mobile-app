import React, { useMemo, useState } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity, ImageBackground } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import NextBtn from "@/components/buttons/NextBtn";
import { COLORS } from "@/constants/colors";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { usersService } from "@/services/usersService";

// Simple local set of genres. IDs should match backend expectations if possible.
const GENRES = [
  { id: "pop", label: "Pop", color: "#FF5A5F", icon: { lib: "Ionicons", name: "musical-notes" as const } },
  { id: "rock", label: "Rock", color: "#3F51B5", icon: { lib: "Ionicons", name: "flash" as const } },
  { id: "hiphop", label: "Hip-Hop", color: "#9C27B0", icon: { lib: "MaterialCommunityIcons", name: "microphone-variant" as const } },
  { id: "latin", label: "Latin", color: "#FF9800", icon: { lib: "Ionicons", name: "sunny" as const } },
  { id: "electronic", label: "Electro", color: "#00BCD4", icon: { lib: "Ionicons", name: "pulse" as const } },
  { id: "indie", label: "Indie", color: "#4CAF50", icon: { lib: "Ionicons", name: "leaf" as const } },
  { id: "jazz", label: "Jazz", color: "#795548", icon: { lib: "MaterialCommunityIcons", name: "saxophone" as const } },
  { id: "rnb", label: "R&B", color: "#E91E63", icon: { lib: "Ionicons", name: "heart" as const } },
  { id: "metal", label: "Metal", color: "#9E9E9E", icon: { lib: "MaterialCommunityIcons", name: "guitar-electric" as const } },
];

const MAX_SELECTION = 5;

export default function GenresOnboardingScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const canSelectMore = selected.length < MAX_SELECTION;

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (!canSelectMore) return prev;
      return [...prev, id];
    });
  };

  const handleSkip = () => {
    router.push("/(onboarding)/notifications" as any);
  };

  const handleContinue = async () => {
    try {
      setSaving(true);
      await usersService.updatePreferredGenres(selected);
    } finally {
      setSaving(false);
      router.push("/(onboarding)/notifications" as any);
    }
  };

  const renderItem = ({ item }: { item: typeof GENRES[number] }) => {
    const isSelected = selected.includes(item.id);
    const disabled = !isSelected && !canSelectMore;
    const IconComp = item.icon.lib === "Ionicons" ? Ionicons : MaterialCommunityIcons;
    return (
      <View style={styles.circleCol}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => toggle(item.id)}
          disabled={disabled}
          style={[styles.circleBtn, isSelected && { borderColor: item.color, borderWidth: 3 }, disabled && styles.disabled]}
        >
          <View style={[styles.iconCircle, { backgroundColor: item.color }]}
          >
            <IconComp name={item.icon.name as any} size={32} color="#000" />
          </View>
        </TouchableOpacity>
        <AppText weight="medium" style={styles.circleLabel}>
          {item.label}
        </AppText>
      </View>
    );
  };

  const data = useMemo(() => GENRES, []);

  return (
    <ImageBackground
      source={require("../../assets/images/tramas/8660.jpg")}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <View style={styles.header}>
        <AppText style={styles.title}>¿Qué géneros te gustan?</AppText>
        <AppText style={styles.subtitle}>
          Elegí hasta {MAX_SELECTION}. Podés cambiarlos después.
        </AppText>
      </View>
      <FlatList
        data={data}
        keyExtractor={(it) => it.id}
        numColumns={3}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        scrollEnabled
        showsVerticalScrollIndicator={false}
      />
      <View style={styles.bottomContainer}>
        <NextBtn onPress={handleContinue} disabled={saving} style={styles.continueButton}>
          <AppText style={styles.continueText}>{saving ? "Guardando..." : "Continuar"}</AppText>
        </NextBtn>
        <NextBtn onPress={handleSkip} disabled={saving} style={styles.skipButton}>
          <AppText style={styles.skipText}>Omitir</AppText>
        </NextBtn>
      </View>
    </ImageBackground>
  );
}

const CHIP_SIZE = 104;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    lineHeight: 40,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary || "#999",
    marginTop: 6,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  circleCol: {
    width: "33.333%",
    alignItems: "center",
    marginBottom: 24,
  },
  circleBtn: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    marginBottom: 4,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  circleLabel: {
    color: "#fff",
    fontSize: 13,
    textAlign: "center",
    marginTop: 2,
  },
  disabled: {
    opacity: 0.4,
  },
  bottomContainer: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
  continueButton: {
    width: "100%",
    marginBottom: 12,
    backgroundColor: COLORS.melodiaPrimary,
  },
  continueText: {
    color: "#fff",
    fontSize: 16,
  },
  skipButton: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  skipText: {
    color: "#999",
    fontSize: 16,
  },
});
