import React, { useState, useRef } from "react";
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
import ArtistProfileView from "./ArtistProfileView";
import ArtistNavBar from "./ArtistNavBar";
import { User } from "@/types/user";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const BANNER_HEIGHT = SCREEN_HEIGHT * 0.30;

interface ArtistUserProfileProps {
  insets: any;
  onBack: () => void;
  onAction: () => void;
  user: User;
  isOwnProfile: boolean;
}

export default function ArtistUserProfile({
  insets,
  onBack,
  onAction,
  user,
  isOwnProfile,
}: ArtistUserProfileProps) {
  const scrollY = useRef(new Animated.Value(0)).current;
  const [activeTab, setActiveTab] = useState('musica');

  // Handlers específicos del artista
  const handleMoreOptions = () => console.log("Más opciones");
  const handlePlay = () => {
    // La lógica real está implementada en ArtistProfileView (handlePlayPausePress)
    console.log("Play function called - handled by ArtistProfileView");
  };
  const handleShuffle = () => {
    // La lógica real está implementada en ArtistProfileView (handleShufflePress)
    console.log("Shuffle function called - handled by ArtistProfileView");
  };

  // Configuración de animaciones para el header principal
  const headerThreshold = BANNER_HEIGHT + insets.top - 40;
  const headerContainerHeight = insets.top + BANNER_HEIGHT + 100;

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

  // Configuración específica para el navbar de artista
  const bannerHeight = BANNER_HEIGHT + insets.top;
  const artistInfoHeight = 80;
  const navBarOriginalPosition = bannerHeight + artistInfoHeight;
  const navBarStickyPosition = insets.top + 56;
  const stickyThreshold = navBarOriginalPosition - navBarStickyPosition;

  const navBarStickyOpacity = scrollY.interpolate({
    inputRange: [stickyThreshold - 10, stickyThreshold + 10],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const navBarOriginalOpacity = scrollY.interpolate({
    inputRange: [stickyThreshold - 10, stickyThreshold + 10],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <View style={[styles.container, { marginBottom: 60 }]}>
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
            {user.username || "Artista"}
          </AppText>

          <View style={styles.stickyRightSpace} />
        </LinearGradient>
      </Animated.View>

      {/* NavBar sticky para artistas - FUERA del ScrollView */}
      <Animated.View
        style={[
          styles.stickyNavBarContainer,
          {
            top: insets.top + 56, // Justo debajo del header principal
            opacity: navBarStickyOpacity,
          }
        ]}
        pointerEvents="auto"
      >
        <ArtistNavBar 
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isSticky={true}
        />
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
        <ArtistProfileView
          user={user}
          insets={insets}
          onBack={onBack}
          onAction={onAction}
          onMoreOptions={handleMoreOptions}
          onPlay={handlePlay}
          onShuffle={handleShuffle}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          navBarOriginalOpacity={navBarOriginalOpacity}
          isOwnProfile={isOwnProfile}
        />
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
  // NavBar sticky para artistas
  stickyNavBarContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 999, // Debajo del header principal pero arriba del contenido
    backgroundColor: COLORS.background,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});