import React, { useMemo, useState } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import PreferencesScreenLayout from "@/components/PreferencesScreenLayout";
import { COLORS } from "@/constants/colors";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { usersService } from "@/services/usersService";

const GENRES = [
  { id: "POP", label: "Pop", color: "#5a70ffff", icon: { lib: "Ionicons", name: "musical-notes" as const } },
  { id: "ROCK", label: "Rock", color: "#ffd600ff", icon: { lib: "Ionicons", name: "flash" as const } },
  { id: "TRAP", label: "Trap", color: "#d831cdff", icon: { lib: "MaterialCommunityIcons", name: "microphone-variant" as const } },
  { id: "REGGAETON", label: "Reggaeton", color: "#ff9800ff", icon: { lib: "MaterialCommunityIcons", name: "party-popper" as const } },
  { id: "ELECTRONICA", label: "Electrónica", color: "#00bcd4ff", icon: { lib: "Ionicons", name: "pulse" as const } },
  { id: "INDIE", label: "Indie", color: "#4caf50ff", icon: { lib: "Ionicons", name: "leaf" as const } },
  { id: "JAZZ", label: "Jazz", color: "#9a7061ff", icon: { lib: "MaterialCommunityIcons", name: "saxophone" as const } },
  { id: "CUMBIA", label: "Cumbia", color: "#e91e63ff", icon: { lib: "Ionicons", name: "heart" as const } },
  { id: "METAL", label: "Metal", color: "#e9e9e9ff", icon: { lib: "MaterialCommunityIcons", name: "guitar-electric" as const } },
  // { id: "FOLK", label: "Folk", color: "#8d6e63ff", icon: { lib: "MaterialCommunityIcons", name: "guitar-acoustic" as const } },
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
      router.push("/(onboarding)/preferences/artists" as any);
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
    <PreferencesScreenLayout
      title="Elegí tus géneros favoritos."
      subtitle={`Podés seleccionar hasta ${MAX_SELECTION}. Vas a poder cambiarlos después.`}
      onContinue={handleContinue}
      onSkip={handleSkip}
      continueText={saving ? "Guardando..." : "Continuar"}
      disabled={saving}
    >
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
    </PreferencesScreenLayout>
  );
}

const CHIP_SIZE = 104;

const styles = StyleSheet.create({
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
});
