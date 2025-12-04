import React from "react";
import { View, TouchableOpacity, StyleSheet, FlatList, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import Header from "@/components/tabs/Header";
import AppText from "@/components/AppText";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import { MotiView } from "moti";
import { LinearGradient } from "expo-linear-gradient";

const { width } = Dimensions.get("window");

export default function CrearIndex() {
  const router = useRouter();
  const { user } = useUser();

  const Card = ({ title, subtitle, icon, to, index, gradient }: any) => (
    <MotiView
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 400, delay: index * 100 }}
    >
      <TouchableOpacity
        style={styles.cardContainer}
        onPress={() => router.push(to)}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={gradient || ["rgba(255,255,255,0.05)", "rgba(255,255,255,0.02)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGradient}
        >
          <View style={styles.iconContainer}>
            {icon}
          </View>
          <View style={styles.textContainer}>
            <AppText weight="bold" style={styles.cardTitle}>{title}</AppText>
            <AppText style={styles.cardSubtitle}>{subtitle}</AppText>
          </View>
          <Feather name="chevron-right" size={20} color="#666" style={{ marginLeft: 'auto' }} />
        </LinearGradient>
      </TouchableOpacity>
    </MotiView>
  );

  const createItems = [
    { 
      title: "Mi Contenido", 
      subtitle: "Gestioná tus álbumes y singles", 
      icon: <Feather name="music" size={24} color="#BB86FC" />, 
      to: '/create/my-content',
      gradient: ["rgba(187, 134, 252, 0.15)", "rgba(187, 134, 252, 0.05)"]
    },
    { 
      title: "Crear Colección", 
      subtitle: "Nuevo álbum, EP o single", 
      icon: <Feather name="plus-circle" size={24} color="#BB86FC" />, 
      to: '/create/create-collection',
      gradient: ["rgba(187, 134, 252, 0.15)", "rgba(187, 134, 252, 0.05)"]
    },
    { 
      title: "Subir Canción", 
      subtitle: "Agregá tracks a tus proyectos", 
      icon: <Feather name="upload-cloud" size={24} color="#BB86FC" />, 
      to: '/create/upload-song',
      gradient: ["rgba(187, 134, 252, 0.15)", "rgba(187, 134, 252, 0.05)"]
    },
    { 
      title: "Publicar", 
      subtitle: "Lanzá tus borradores al mundo", 
      icon: <Feather name="send" size={24} color="#BB86FC" />, 
      to: '/create/publish',
      gradient: ["rgba(187, 134, 252, 0.15)", "rgba(187, 134, 252, 0.05)"]
    },
    { 
      title: "Programar", 
      subtitle: "Planificá tus futuros lanzamientos", 
      icon: <Feather name="calendar" size={24} color="#BB86FC" />, 
      to: '/create/schedule',
      gradient: ["rgba(187, 134, 252, 0.15)", "rgba(187, 134, 252, 0.05)"]
    },
  ];

  return (
    <View style={styles.container}>
      <Header
        username={user.username}
        photo={user.profilePhoto}
        right={
          <AppText weight="bold" style={{ color: COLORS.textPrimary, fontSize: 24 }}>
            Crear
          </AppText>
        }
      />

      <MotiView
        from={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "timing", duration: 500 }}
        style={{ paddingHorizontal: 16, marginTop: 16 }}
      >
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/create/fast-complete")}
          activeOpacity={0.9}
          style={styles.aiButton}
        >
            <View style={styles.aiIconContainer}>
              <MaterialIcons name="auto-awesome" size={28} color="#BB86FC" />
            </View>
            <View style={{ flex: 1 }}>
              <AppText weight="bold" style={styles.aiTitle}>Fast Complete</AppText>
              <AppText style={styles.aiSubtitle}>Creá con asistencia de IA</AppText>
            </View>
            <Feather name="arrow-right" size={24} color="#BB86FC" />
        </TouchableOpacity>
      </MotiView>

      <FlatList
        data={createItems}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={styles.scrollContent}
        renderItem={({ item, index }) => (
          <Card 
            title={item.title} 
            subtitle={item.subtitle} 
            icon={item.icon} 
            to={item.to} 
            index={index}
            gradient={item.gradient}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  cardContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 0,
  },
  cardGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  cardTitle: {
    color: "#fff",
    fontSize: 18,
    marginBottom: 4,
  },
  cardSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
  aiButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 20,
    backgroundColor: "rgba(138, 43, 226, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(138, 43, 226, 0.4)",
  },
  aiIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(138, 43, 226, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  aiTitle: {
    color: "#fff",
    fontSize: 20,
  },
  aiSubtitle: {
    color: "#BB86FC",
    fontSize: 14,
  },
});
