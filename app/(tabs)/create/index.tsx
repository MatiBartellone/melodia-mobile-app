import React from "react";
import { View, TouchableOpacity, StyleSheet, FlatList } from "react-native";
import { useRouter } from "expo-router";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { Feather } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";

export default function CrearIndex() {
  const router = useRouter();
  const { user } = useUser();

  const Card = ({ title, subtitle, icon, to }: any) => (
    <TouchableOpacity style={styles.playlistCard} onPress={() => router.push(to)} activeOpacity={0.9}>
      <View style={[styles.playlistImage, styles.placeholderImage]}>{icon}</View>
      <View style={styles.playlistInfo}>
        <AppText weight="bold" style={styles.playlistName}>{title}</AppText>
        <AppText style={styles.playlistDetails}>{subtitle}</AppText>
      </View>
    </TouchableOpacity>
  );

  const createItems = [
    { title: "Mi contenido", subtitle: "Tus álbumes, singles y playlists", icon: <Feather name="music" size={28} color="#BB86FC" />, to: '/create/my-content' },
    { title: "Crear colección", subtitle: "Álbumes, EPs o playlists oficiales", icon: <Feather name="layers" size={28} color="#BB86FC" />, to: '/create/create-collection' },
    { title: "Subir canción", subtitle: "Subí audio en alta calidad", icon: <Feather name="upload" size={28} color="#BB86FC" />, to: '/create/upload-song' },
    { title: "Publicar colección", subtitle: "Revisá y publicá tus colecciones", icon: <Feather name="check-circle" size={28} color="#BB86FC" />, to: '/create/publish' },
    { title: "Programar colección", subtitle: "Elige fecha y hora para publicar", icon: <Feather name="clock" size={28} color="#BB86FC" />, to: '/create/schedule' },
  ];

  return (
    <View style={styles.container}>
      <Header
        username={user.username}
        photo={user.profilePhoto}
        right={
          <AppText
            weight="bold"
            style={{ color: COLORS.textPrimary, fontSize: 24 }}
          >
            Crear
          </AppText>
        }
      />

      <TouchableOpacity
        style={styles.aiButton}
        onPress={() => router.push("/(tabs)/create/fast-complete")}
        activeOpacity={0.9}
      >
        <View style={[styles.playlistImage, styles.aiImageContainer]}>
          <AppText style={styles.aiEmoji}>✨</AppText>
        </View>
        <View style={styles.playlistInfo}>
          <AppText weight="bold" style={styles.aiTitle}>Fast Complete</AppText>
          <AppText style={styles.aiSubtitle}>
            Con asistencia de IA
          </AppText>
        </View>
      </TouchableOpacity>

      <FlatList
        data={createItems}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={styles.scrollContent}
        renderItem={({ item }) => (
          <Card title={item.title} subtitle={item.subtitle} icon={item.icon} to={item.to} />
        )}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    position: "relative"
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  playlistCard: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginHorizontal: 16,
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(187, 134, 252, 0.1)",
  },
  playlistImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "rgba(187, 134, 252, 0.05)",
  },
  placeholderImage: {
    alignItems: "center",
    justifyContent: "center",
  },
  playlistInfo: {
    marginLeft: 12,
  },
  playlistName: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  playlistDetails: {
    color: COLORS.textSecondary,
    marginTop: 4,
    fontSize: 13,
  },
  aiButton: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginHorizontal: 16,
    backgroundColor: "rgba(138, 43, 226, 0.15)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(138, 43, 226, 0.4)",
  },
  aiImageContainer: {
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  aiEmoji: {
    fontSize: 28,
  },
  aiTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  aiSubtitle: {
    color: "#BB86FC",
    marginTop: 4,
    fontSize: 13,
  },
});
