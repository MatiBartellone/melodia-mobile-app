import React from "react";
import { View, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import HeaderAlt from "@/components/tabs/HeaderAlt";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { Feather } from "@expo/vector-icons";

export default function SelectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const suggestions = params.suggestions ? JSON.parse(params.suggestions as string) : [];
  const type = params.type as string;

  const handleSelect = (suggestion: any) => {
    router.push({
      pathname: "/(tabs)/create/fast-complete/review",
      params: {
        suggestion: JSON.stringify(suggestion),
        type,
      },
    });
  };

  const handleManual = () => {
    if (type === "song") {
      router.push("/(tabs)/create/upload-song");
    } else {
      router.push("/(tabs)/create/create-collection");
    }
  };

  return (
    <View style={styles.container}>
      <HeaderAlt title="Seleccionar opción" transparent />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText style={styles.title}>
          Encontramos estas opciones
        </AppText>
        <AppText style={styles.subtitle}>
          Seleccioná la que mejor coincida con tu idea.
        </AppText>

        {suggestions.map((item: any, index: number) => (
          <TouchableOpacity
            key={index}
            style={styles.card}
            onPress={() => handleSelect(item)}
          >
            <View style={styles.cardHeader}>
              <AppText weight="bold" style={styles.cardTitle}>{item.title}</AppText>
              <View style={styles.badge}>
                <AppText style={styles.badgeText}>{item.type || type}</AppText>
              </View>
            </View>
            
            <AppText style={styles.artists}>
              {item.primary_artists?.join(", ")}
            </AppText>
            
            {item.description && (
              <AppText style={styles.description}>
                {item.description}
              </AppText>
            )}

            <View style={styles.tags}>
              {item.genres?.slice(0, 3).map((g: string, i: number) => (
                <View key={i} style={styles.tag}>
                  <AppText style={styles.tagText}>{g}</AppText>
                </View>
              ))}
              {item.year && (
                <View style={styles.tag}>
                  <AppText style={styles.tagText}>{item.year}</AppText>
                </View>
              )}
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={styles.manualBtn} onPress={handleManual}>
          <AppText style={styles.manualBtnText}>Ninguna de estas (Manual)</AppText>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingBottom: 150, // Added padding for player overlap
  },
  title: {
    fontSize: 22,
    color: "#fff",
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#aaa",
    marginBottom: 24,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 18,
    color: "#fff",
    flex: 1,
    marginRight: 12,
  },
  badge: {
    backgroundColor: "rgba(138, 43, 226, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    color: "#BB86FC",
    fontSize: 12,
    fontWeight: "bold",
    textTransform: "capitalize",
  },
  artists: {
    fontSize: 16,
    color: "#ddd",
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: "#aaa",
    fontStyle: "italic",
    marginBottom: 12,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    color: "#ccc",
    fontSize: 12,
  },
  manualBtn: {
    marginTop: 20,
    padding: 16,
    alignItems: "center",
  },
  manualBtnText: {
    color: "#aaa",
    fontSize: 16,
    textDecorationLine: "underline",
  },
});
