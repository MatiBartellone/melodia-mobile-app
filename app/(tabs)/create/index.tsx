import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import AppText from "@/components/AppText";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";

export default function CrearIndex() {
  const router = useRouter();

  const Card = ({ title, subtitle, colors, icon, to }: any) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(to)}
      activeOpacity={0.85}
    >
      <LinearGradient
        colors={colors}
        style={styles.cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.cardTop}>{icon}</View>
        <AppText weight="bold" style={styles.cardTitle}>
          {title}
        </AppText>
        <AppText style={styles.cardSubtitle}>{subtitle}</AppText>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={{ gap: 12 }}>
        <Card
          title="Mi contenido"
          subtitle="Tus álbumes, singles y playlists"
          to="/create/my-content"
          colors={[COLORS.tertiary , COLORS.primary]}
          icon={<Feather name="music" size={28} color="#fff" />}
        />
        <Card
          title="Crear colección"
          subtitle="Álbumes, EPs o playlists oficiales"
          to="/create/create-collection"
          colors={[COLORS.tertiary , COLORS.primary]}
          icon={<Feather name="layers" size={28} color="#fff" />}
        />

        <Card
          title="Subir canción"
          subtitle="Súbela en alta calidad y agrega metadatos"
          to="/create/upload-song"
          colors={[COLORS.tertiary , COLORS.primary]}
          icon={<Feather name="upload" size={28} color="#fff" />}
        />

        <Card
          title="Publicar colección"
          subtitle="Revisa y publica tus colecciones"
          to="/create/publish"
          colors={[COLORS.tertiary , COLORS.primary]}
          icon={<Feather name="check-circle" size={28} color="#fff" />}
        />

        <Card
          title="Programar colección"
          subtitle="Elige fecha y hora para publicar"
          to="/create/schedule"
          colors={[COLORS.tertiary, COLORS.primary]}
          icon={<Feather name="clock" size={28} color="#fff" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, overflow: "hidden", marginBottom: 12, height: 120 },
  cardGradient: { flex: 1, padding: 16, justifyContent: "center" },
  cardTop: { position: "absolute", right: 12, top: 12, opacity: 0.95 },
  cardTitle: { color: "#fff", fontSize: 18 },
  cardSubtitle: { color: "rgba(255,255,255,0.9)", marginTop: 6, fontSize: 13 },
});
