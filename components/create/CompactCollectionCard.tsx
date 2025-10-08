import React from "react";
import { TouchableOpacity, View, Image, StyleSheet } from "react-native";
import AppText from "../AppText";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";

export default function CompactCollectionCard({
  id,
  cover,
  title,
  state,
  type,
  selected,
  onPress,
}: {
  id: string;
  cover?: string | null;
  title: string;
  state?: string;
  type?: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.card, selected && styles.cardActive]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {cover ? (
        <Image source={{ uri: cover }} style={styles.cover} />
      ) : (
        <View style={styles.cover}>
          <Feather name="image" size={20} color="#aaa" />
        </View>
      )}
      <AppText style={styles.title} numberOfLines={1}>
        {title}
      </AppText>
      <View style={styles.badgeColumn}>
        {state && (
          <View style={styles.badge}>
            <AppText style={styles.badgeText}>{state === "draft" || state === "Borrador" ? "Borrador" : state === "scheduled" || state === "Programado" ? "Programada" : state}</AppText>
          </View>
        )}
        {type && (
          <View style={[styles.typeBadge, { marginTop: 6 }]}>
            <AppText style={styles.typeBadgeText}>{type === "single" ? "Single" : type}</AppText>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 120,
    height: 170,
    backgroundColor: "#232323",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    justifyContent: "flex-start",
    marginRight: 12,
    borderWidth: 2,
    borderColor: "transparent",
  },
  cardActive: {
    borderColor: COLORS.primary ?? "#1DB954",
    backgroundColor: "rgba(29,185,84,0.06)",
  },
  cover: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: "#181818",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "#fff",
    marginTop: 8,
    fontSize: 13,
    textAlign: "center",
    width: "100%",
  },
  badge: {
    marginTop: 6,
    backgroundColor: "rgba(255,255,255,0.04)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: { color: "#aaa", fontSize: 11 },
  typeBadge: {
    marginTop: 6,
    backgroundColor: "rgba(255,255,255,0.02)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeBadgeText: { color: "#ccc", fontSize: 11 },
  badgeColumn: { flexDirection: 'column', alignItems: 'center', marginTop: 6 },
});
