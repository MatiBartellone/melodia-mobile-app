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
    <TouchableOpacity style={styles.cardWrapper} onPress={() => router.push(to)} activeOpacity={0.9}>
      <LinearGradient colors={colors} style={styles.cardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.cardTop}>{icon}</View>
        <AppText weight="bold" style={styles.cardTitle}>{title}</AppText>
        <AppText style={styles.cardSubtitle}>{subtitle}</AppText>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.innerOverlay}>
        <View style={styles.grid}>
          <View style={styles.fullRow}>
            <TouchableOpacity style={styles.cardFullWrapper} onPress={() => router.push('/create/my-content')} activeOpacity={0.9}>
              <LinearGradient colors={[COLORS.tertiary, COLORS.primary]} style={styles.cardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <View style={styles.cardTop}><Feather name="music" size={28} color="#fff" /></View>
                <AppText weight="bold" style={styles.cardTitle}>Mi contenido</AppText>
                <AppText style={styles.cardSubtitle}>Tus álbumes, singles y playlists</AppText>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <View style={styles.twoCol}>
            <Card title="Crear colección" subtitle="Álbumes, EPs o playlists oficiales" to="/create/create-collection" colors={[COLORS.primary, '#1b8b7a']} icon={<Feather name="layers" size={28} color="#fff" />} />
            <Card title="Subir canción" subtitle="Subí audio en alta calidad" to="/create/upload-song" colors={[COLORS.tertiary, '#3b7bd3']} icon={<Feather name="upload" size={28} color="#fff" />} />
          </View>

          <View style={styles.twoCol}>
            <Card title="Publicar colección" subtitle="Revisá y publicá tus colecciones" to="/create/publish" colors={['#2d3436', COLORS.primary]} icon={<Feather name="check-circle" size={28} color="#fff" />} />
            <Card title="Programar colección" subtitle="Elige fecha y hora para publicar" to="/create/schedule" colors={['#5d2a7b', COLORS.primary]} icon={<Feather name="clock" size={28} color="#fff" />} />
          </View>
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  innerOverlay: { flex: 1, backgroundColor: 'rgba(255,255,255,0.01)', paddingTop: 8 },
  grid: { padding: 16, display: 'flex', gap: 12 },
  fullRow: { width: '100%', marginBottom: 12 },
  twoCol: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  cardWrapper: { width: '48%', height: 140, borderRadius: 14, overflow: 'hidden' },
  cardFullWrapper: { width: '100%', height: 160, borderRadius: 14, overflow: 'hidden' },
  cardGradient: { flex: 1, padding: 16, justifyContent: 'center' },
  cardTop: { position: 'absolute', right: 12, top: 12, opacity: 0.95 },
  cardTitle: { color: '#fff', fontSize: 18 },
  cardSubtitle: { color: 'rgba(255,255,255,0.9)', marginTop: 6, fontSize: 13 },
});
