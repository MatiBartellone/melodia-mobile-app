import React from "react";
import { View, TouchableOpacity, StyleSheet, FlatList } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useRouter } from "expo-router";

// Placeholder data: deberías pasar la colección seleccionada o cargar del backend
const mockCollection = {
  title: "Mi nuevo EP",
  cover: null,
  songs: [
    { id: "1", title: "Tema 1" },
    { id: "2", title: "Tema 2" },
  ],
};

export default function Publish() {
  const router = useRouter();

  const handlePublishNow = async () => {
    // Integrar llamada a API para publicar
    alert("Colección publicada (placeholder). Integra tu backend.");
    router.push("/crear");
  };

  return (
    <View style={{ flex: 1 }}>
      <AppText weight="bold" style={{ fontSize: 18, color: "#fff" }}>
        Publicar colección
      </AppText>

      <View style={styles.previewCard}>
        <AppText weight="bold" style={{ fontSize: 16 }}>
          {mockCollection.title}
        </AppText>
        <FlatList
          data={mockCollection.songs}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <AppText style={{ marginTop: 8 }}>{item.title}</AppText>
          )}
        />
      </View>

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={handlePublishNow}
        activeOpacity={0.85}
      >
        <AppText weight="bold" style={{ color: "#fff" }}>
          Publicar ahora
        </AppText>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.ghostBtn}
        onPress={() => router.push("/crear/schedule")}
        activeOpacity={0.85}
      >
        <AppText weight="bold">Programar publicación</AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  previewCard: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary ?? "#1DB954",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  ghostBtn: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
});
