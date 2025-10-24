import React from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import AppText from "../AppText";
import { COLORS } from "@/constants/colors";

export function Chip({
  label,
  selected,
  onPress,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: any;
}) {
  return (
    <TouchableOpacity
      style={[styles.chip, selected && { backgroundColor: COLORS.primary ?? '#1DB954' }, style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <AppText style={{ color: selected ? "#fff" : "#aaa", fontWeight: "bold", fontSize: 16 }}>
        {label}
      </AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginTop: 4,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: COLORS.primary ?? "#1DB954",
  },
});