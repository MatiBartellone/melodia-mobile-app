import Toast from "@/components/Toast";
import { useState, useRef } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";

const PROFILE_SIZE = 120;
const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function UserProfileScreen() {
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error";
  }>({
    visible: false,
    message: "",
    type: "success",
  });

  const handleBack = () => {
    router.push("/(tabs)");
  };

  const handleEdit = () => {
    // Navegar a editar perfil
    router.push("/(tabs-alt)/user_config");
  };

  const handleMoreOptions = () => {
    // Mostrar opciones adicionales
    console.log("Más opciones");
  };

  // Deberían ser los atos reales del usuario
  const followingCount = 0;
  const followersCount = 0;
  const firstLetter = user.username ? user.username[0].toUpperCase() : "?";

  // Punto donde aparece el header (cuando se oculta el username)
  const headerThreshold = 80; // Ajusta este valor según necesites

  // Altura estimada del header con degradado
  const headerContainerHeight = insets.top + 60 + PROFILE_SIZE; // top + back button + profile + buttons + padding

  // Animación para el header
  const headerOpacity = scrollY.interpolate({
    inputRange: [headerThreshold - 20, headerThreshold],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const headerTranslateY = scrollY.interpolate({
    inputRange: [headerThreshold - 20, headerThreshold],
    outputRange: [-60, 0],
    extrapolate: "clamp",
  });

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          // styles.notchBackground,
          {
            opacity: headerOpacity,
          },
        ]}
      />

      {/* Header animado que aparece al hacer scroll */}
      <Animated.View
        style={[
          styles.stickyHeader,
          {
            height: insets.top + 56,
            opacity: headerOpacity,
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <LinearGradient
          colors={["#0B0B0B", COLORS.tertiary]}
          style={[styles.stickyHeaderGradient, { paddingTop: insets.top }]}
        >
          <TouchableOpacity onPress={handleBack} style={styles.stickyBackBtn}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>

          <AppText weight="bold" style={styles.stickyHeaderTitle}>
            {user.username || "Tu perfil"}
          </AppText>

          <View style={styles.stickyRightSpace} />
        </LinearGradient>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            minHeight: SCREEN_HEIGHT + headerContainerHeight - 100, // Permite scroll hasta el final del header
          },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        {/* Header con degradado */}
        <LinearGradient
          colors={[COLORS.tertiary, "#0B0B0B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.headerContainer, { paddingTop: insets.top }]}
        >
          {/* Flecha atrás */}
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Feather name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>

          {/* Contenido del perfil */}
          <View style={styles.profileContent}>
            {/* Foto de perfil */}
            <View style={styles.profileImageContainer}>
              {user.photo ? (
                <Image
                  source={{ uri: user.photo }}
                  style={styles.profileImage}
                />
              ) : (
                <View style={styles.profileAvatar}>
                  <AppText style={styles.avatarText}>{firstLetter}</AppText>
                </View>
              )}
            </View>

            {/* Info del usuario */}
            <View style={styles.userInfo}>
              <AppText weight="bold" style={styles.username}>
                {user.username || "Usuario"}
              </AppText>
              <View style={styles.followInfoContainer}>
                <AppText weight="medium" style={styles.followNumber}>
                  {followingCount}
                </AppText>
                <AppText style={styles.followText}> Seguidos ･ </AppText>
                <AppText weight="medium" style={styles.followNumber}>
                  {followersCount}
                </AppText>
                <AppText style={styles.followText}> Seguidores</AppText>
              </View>
            </View>
          </View>

          {/* Botones */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity onPress={handleEdit} style={styles.editBtn}>
              <AppText weight="medium" style={styles.editBtnText}>
                Editar
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleMoreOptions}
              style={styles.moreBtn}
            >
              <Feather
                name="more-horizontal"
                size={20}
                color={COLORS.textPrimary}
              />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Contenido scrolleable */}
        <View style={styles.content}>
          <AppText weight="bold" style={styles.subtTitle}>Playlists</AppText>
        </View>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0B",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  stickyHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  stickyHeaderGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  stickyBackBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  stickyHeaderTitle: {
    flex: 1,
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
  },
  stickyRightSpace: {
    width: 40, // Para centrar el título
  },
  // Estilos originales
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "flex-start",
    justifyContent: "center",
    marginBottom: 20,
  },
  profileContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  profileImageContainer: {
    marginRight: 16,
  },
  profileImage: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
  },
  profileAvatar: {
    width: PROFILE_SIZE,
    height: PROFILE_SIZE,
    borderRadius: PROFILE_SIZE / 2,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 48,
    fontWeight: "bold",
  },
  userInfo: {
    flex: 1,
    justifyContent: "center",
  },
  username: {
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  followInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  followNumber: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  followText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  editBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
    marginRight: 12,
  },
  editBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  moreBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 5,
    paddingBottom: 40,
  },
  subtTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    marginBottom: 20,
  },
});
