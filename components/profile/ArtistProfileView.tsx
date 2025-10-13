import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  StyleSheet,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";
import { useUser } from "@/context/user-context";
import ArtistNavBar from "./ArtistNavBar";
import ArtistInfoSection from "./artist-sections/ArtistInfoSection";
import ArtistMusicSection from "./artist-sections/ArtistMusicSection";

interface ArtistProfileViewProps {
  user: ReturnType<typeof useUser>["user"];
  insets: any;
  onBack: () => void;
  onEdit: () => void;
  onMoreOptions: () => void;
  onPlay: () => void;
  onShuffle: () => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  navBarOriginalOpacity: Animated.AnimatedAddition<number>;
  isOwnProfile: boolean;
}

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");
const BANNER_HEIGHT = SCREEN_HEIGHT * 0.35;

export default function ArtistProfileView({
  user,
  insets,
  onBack,
  onEdit,
  onMoreOptions,
  onPlay,
  onShuffle,
  activeTab,
  onTabChange,
  navBarOriginalOpacity,
  isOwnProfile,
}: ArtistProfileViewProps) {
  const monthlyListeners = 0;
  const bannerHeight = BANNER_HEIGHT + insets.top;
  const [isShuffleActive, setIsShuffleActive] = useState(false);

  const renderTabContent = () => {
    switch (activeTab) {
      case "musica":
        return (
          <ArtistMusicSection
            user={user}
            isOwnProfile={isOwnProfile}
            onSeeMorePress={() => onTabChange("informacion")}
          />
        );
      case "informacion":
        return <ArtistInfoSection user={user} />;
      default:
        return null;
    }
  };

  const handleShufflePress = () => {
    setIsShuffleActive(!isShuffleActive);
    onShuffle();
  };

  return (
    <>
      {/* Banner del artista */}
      <View style={[styles.bannerContainer, { height: bannerHeight }]}>
        {/* Banner background */}
        {user.profilePhoto ? (
          <Image source={{ uri: user.profilePhoto }} style={styles.bannerImage} />
        ) : (
          <LinearGradient
            colors={[COLORS.tertiary, COLORS.primary]}
            style={styles.bannerGradient}
          />
        )}

        {/* Overlay del notch/status bar */}
        <View style={[styles.notchOverlay, { height: insets.top }]} />

        {/* Botón de atrás sobre el banner */}
        <TouchableOpacity
          onPress={onBack}
          style={[styles.bannerBackBtn, { top: insets.top + 10 }]}
        >
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Overlay gradient */}
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.8)"]}
          style={styles.bannerOverlay}
        />

        {/* Nombre del artista */}
        <View style={styles.artistNameContainer}>
          <AppText weight="black" style={styles.artistName}>
            {user.username || "Artista"}
          </AppText>
        </View>
      </View>

      {/* Información del artista */}
      <View style={styles.artistInfoContainer}>
        <AppText style={styles.monthlyListeners}>
          {monthlyListeners.toLocaleString()} oyentes mensuales
        </AppText>

        <View style={styles.artistButtonContainer}>
          <View style={styles.leftButtons}>
            <TouchableOpacity onPress={onEdit} style={styles.followBtn}>
              <AppText weight="medium" style={styles.followBtnText}>
                {isOwnProfile ? "Editar" : "Seguir"}
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity onPress={onMoreOptions} style={styles.moreBtn}>
              <Feather
                name="more-vertical"
                size={20}
                color={COLORS.textPrimary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.rightButtons}>
            <View style={styles.shuffleBtnContainer}>
              <TouchableOpacity
                onPress={handleShufflePress}
                style={styles.shuffleBtn}
              >
                <Ionicons
                  name="shuffle"
                  size={28}
                  color={
                    isShuffleActive ? COLORS.secondary : COLORS.textSecondary
                  }
                />
              </TouchableOpacity>
              {isShuffleActive && <View style={styles.shuffleDot} />}
            </View>

            <TouchableOpacity onPress={onPlay} style={styles.playBtn}>
              <Ionicons name="play" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* NavBar normal (en su posición original) - SE OCULTA al hacer scroll */}
      <Animated.View style={{ opacity: navBarOriginalOpacity }}>
        <ArtistNavBar activeTab={activeTab} onTabChange={onTabChange} />
      </Animated.View>

      {/* Contenido de las pestañas */}
      {renderTabContent()}
    </>
  );
}

const styles = StyleSheet.create({
  // Estilos del banner
  bannerContainer: {
    width: SCREEN_WIDTH,
    position: "relative",
  },
  bannerImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  bannerGradient: {
    width: "100%",
    height: "100%",
  },
  notchOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 1,
  },
  bannerBackBtn: {
    position: "absolute",
    left: 16,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 20,
  },
  bannerOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "50%",
  },
  artistNameContainer: {
    position: "absolute",
    bottom: 8,
    left: 16,
    right: 16,
  },
  artistName: {
    fontSize: 40,
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },

  // Información del artista
  artistInfoContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.background,
  },
  monthlyListeners: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  artistButtonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  leftButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  followBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    borderRadius: 20,
    backgroundColor: "transparent",
    marginRight: 12,
  },
  followBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  moreBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  rightButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  shuffleBtnContainer: {
    alignItems: "center",
    marginRight: 8,
    position: "relative",
  },
  shuffleBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  shuffleDot: {
    position: "absolute",
    bottom: 0,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.secondary,
  },
  playBtn: {
    width: 50,
    height: 50,
    borderRadius: 28,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
    paddingLeft: 2,
  },

  // Contenido de las pestañas
  tabContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    minHeight: 300,
  },
  tabContentText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    textAlign: "center",
  },
});
