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
  { id: "pop", label: "Pop", color: "#5a70ffff", icon: { lib: "Ionicons", name: "musical-notes" as const } },
  { id: "rock", label: "Rock", color: "#ffd600ff", icon: { lib: "Ionicons", name: "flash" as const } },
  { id: "hiphop", label: "Hip-Hop", color: "#d831cdff", icon: { lib: "MaterialCommunityIcons", name: "microphone-variant" as const } },
  { id: "latin", label: "Latin", color: "#ff9800ff", icon: { lib: "MaterialCommunityIcons", name: "party-popper" as const } },
  { id: "electronic", label: "Electro", color: "#00bcd4ff", icon: { lib: "Ionicons", name: "pulse" as const } },
  { id: "indie", label: "Indie", color: "#4caf50ff", icon: { lib: "Ionicons", name: "leaf" as const } },
  { id: "jazz", label: "Jazz", color: "#9a7061ff", icon: { lib: "MaterialCommunityIcons", name: "saxophone" as const } },
  { id: "rnb", label: "R&B", color: "#e91e63ff", icon: { lib: "Ionicons", name: "heart" as const } },
  { id: "metal", label: "Metal", color: "#e9e9e9ff", icon: { lib: "MaterialCommunityIcons", name: "guitar-electric" as const } },
];

const MAX_SELECTION = 5;

export default function OnboardingGenresScreen() {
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
    router.replace("/(tabs)");
  };

  const handleContinue = async () => {
    try {
      setSaving(true);
      await usersService.updatePreferredGenres(selected);
    } finally {
      setSaving(false);
      router.push("/(onboarding)/preferences/notifications" as any);
    }
  };

  const renderItem = ({ item }: { item: typeof GENRES[number] }) => {
    const isSelected = selected.includes(item.id);
    const disabled = !isSelected && !canSelectMore;
    const IconComp = item.icon.lib === "Ionicons" ? Ionicons : MaterialCommunityIcons;
    return (
      <View style={styles.rectCol}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => toggle(item.id)}
          disabled={disabled}
          style={[styles.rectBtn, isSelected && { borderColor: item.color, borderWidth: 3 }, disabled && styles.disabled]}
        >
          <IconComp name={item.icon.name as any} size={40} color={isSelected ? item.color : "#fff"} style={styles.rectIcon} />
          <AppText weight="medium" style={styles.rectLabel}>
            {item.label}
          </AppText>
        </TouchableOpacity>
      </View>
    );
  };

  const data = useMemo(() => GENRES, []);

  return (
    <ImageBackground
      source={require("../../../assets/images/tramas/8660.jpg")}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <View style={styles.header}>
        <AppText style={styles.title}>
          Elegí tus géneros favoritos.
        </AppText>
      </View>

      <View style={styles.contentHeader}>
        <AppText style={styles.subtitle}>
          Podés seleccionar hasta {MAX_SELECTION}. Vas a poder cambiarlos después.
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

      {/* Bottom buttons */}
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
    paddingBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    lineHeight: 40,
  },
  contentHeader: {
    paddingHorizontal: 24,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary || "#999",
    lineHeight: 18,
    marginBottom: 8,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingVertical: 30,
  },
  rectCol: {
    width: "33.333%",
    alignItems: "center",
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  rectBtn: {
    width: 104,
    height: 120,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.10)",
    borderColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    marginBottom: 4,
    padding: 0,
  },
  rectIcon: {
    marginBottom: 8,
  },
  rectLabel: {
    color: "#fff",
    fontSize: 15,
    textAlign: "center",
    marginTop: 0,
  },
  disabled: {
    opacity: 0.4,
  },
  bottomContainer: {
    position: "absolute",
    bottom: 40,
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
