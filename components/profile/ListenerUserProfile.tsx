import React, { useRef } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import ListenerProfileView from "./ListenerProfileView";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const PROFILE_SIZE = 120;

interface ListenerUserProfileProps {
  insets: any;
  onBack: () => void;
  onEdit: () => void;
  user: any;
  isOwnProfile: boolean;
}

export default function ListenerUserProfile({
  insets,
  onBack,
  onEdit,
  user,
  isOwnProfile,
}: ListenerUserProfileProps) {
  const scrollY = useRef(new Animated.Value(0)).current;

  // Handlers específicos del oyente
  const handleMoreOptions = () => console.log("Más opciones");
  const handleFollow = () => console.log("Seguir usuario");

  // Configuración de animaciones para el header principal
  const headerThreshold = 80;
  const headerContainerHeight = insets.top + 60 + PROFILE_SIZE;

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
      {/* Header animado principal */}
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
          colors={[COLORS.background, COLORS.tertiary]}
          style={[styles.stickyHeaderGradient, { paddingTop: insets.top }]}
        >
          <TouchableOpacity onPress={onBack} style={styles.stickyBackBtn}>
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
          { minHeight: SCREEN_HEIGHT + headerContainerHeight - 100 },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        <ListenerProfileView
          user={user}
          insets={insets}
          onBack={onBack}
          onEdit={isOwnProfile ? onEdit : handleFollow}
          onMoreOptions={handleMoreOptions}
          isOwnProfile={isOwnProfile}
        />

        {/* Contenido scrolleable para oyentes */}
        <View style={styles.content}>
          {user.bio && (
            <>
              <AppText weight="bold" style={styles.subtTitle}>
                Biografía
              </AppText>
              <AppText style={styles.bioText}>{user.bio}</AppText>
            </>
          )}
          <AppText weight="bold" style={styles.subtTitle}>
            Playlists
          </AppText>
          {/* Aquí puedes agregar las playlists del usuario */}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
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
  bioText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    marginBottom: 20,
  },
});
