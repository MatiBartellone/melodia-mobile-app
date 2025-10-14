import React, { useEffect, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Image, Modal } from "react-native";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/colors";
import AppText from "@/components/AppText";
import SimpleToast from "@/components/toasts/SimpleToast";
import { usePlaylists } from "@/context/playlist-context";

interface FullScreenPlayerProps {
  visible: boolean;
  onClose: () => void;
  songTitle: string;
  songId: string;
  artistName: string;
  coverUrl: string | null;
  isPlaying: boolean;
  position: number;
  duration: number;
  barWidth: number;
  onTogglePlay: () => void;
  onSeekStart: (x: number, width: number) => void;
  onSeekMove: (x: number, width: number) => void;
  onSeekEnd: (x: number, width: number) => void;
  onBarLayout: (width: number) => void;
  onSkipBack: () => void;
  onSkipForward: () => void;
  formatTime: (ms: number) => string;
}

export default function FullScreenPlayer({
  visible,
  onClose,
  songTitle,
  songId,
  artistName,
  coverUrl,
  isPlaying,
  position,
  duration,
  barWidth,
  onTogglePlay,
  onSeekStart,
  onSeekMove,
  onSeekEnd,
  onBarLayout,
  onSkipBack,
  onSkipForward,
  formatTime,
}: FullScreenPlayerProps) {
  const { likeSong, unlikeSong, isSongLiked, refreshLikedSongs } =
    usePlaylists();
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const showToast = (message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2000);
  };

  const progress = duration > 0 ? position / duration : 0;

  const toggleLike = async () => {
    try {
      if (isSongLiked(songId)) {
        await unlikeSong(songId);
        showToast("Canción eliminada de Tus me gusta");
      } else {
        await likeSong(songId);
        showToast("Canción agregada a Tus me gusta");
      }

      await refreshLikedSongs();
    } catch (error) {
      console.error("Error updating like status:", error);
      showToast("Error al actualizar el estado de Me gusta");
    }
  };

  return (
    <Modal
      key={songId}
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <LinearGradient
        colors={[COLORS.tertiary, COLORS.primary, "#0B0B0B"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.container]}
      >
        <SimpleToast visible={toastVisible} message={toastMessage} />

        {/* Header con controles */}
        <View style={[styles.header]}>
          <TouchableOpacity onPress={onClose} style={styles.headerButton}>
            <Feather name="chevron-down" size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton}>
            <Feather name="more-horizontal" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Contenido principal */}
        <View style={styles.content}>
          {/* Cover de la canción */}
          <Image
            source={
              coverUrl
                ? { uri: coverUrl }
                : require("@/assets/images/melodia-logo-white.png")
            }
            style={styles.cover}
          />

          {/* Información de la canción */}
          <View style={styles.songInfo}>
            <View style={styles.songTextContainer}>
              <AppText style={styles.songTitle} numberOfLines={1}>
                {songTitle}
              </AppText>
              <AppText style={styles.artistName} numberOfLines={1}>
                {artistName}
              </AppText>
            </View>
            <TouchableOpacity onPress={toggleLike} style={styles.likeButton}>
              {isSongLiked(songId) ? (
                <FontAwesome name="heart" size={24} color={COLORS.secondary} />
              ) : (
                <FontAwesome name="heart-o" size={24} color="#fff" />
              )}
            </TouchableOpacity>
          </View>

          {/* Barra de progreso */}
          <View style={styles.progressSection}>
            <View
              style={styles.progressBarContainer}
              onLayout={(e) => onBarLayout(e.nativeEvent.layout.width)}
              onStartShouldSetResponder={() => true}
              onResponderGrant={(evt) =>
                onSeekStart(evt.nativeEvent.locationX, barWidth)
              }
              onResponderMove={(evt) =>
                onSeekMove(evt.nativeEvent.locationX, barWidth)
              }
              onResponderRelease={(evt) =>
                onSeekEnd(evt.nativeEvent.locationX, barWidth)
              }
            >
              <View style={styles.progressBarBackground}>
                <LinearGradient
                  colors={[COLORS.secondary, COLORS.tertiary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[
                    styles.progressBarFill,
                    { width: `${Math.max(0, Math.min(100, progress * 100))}%` },
                  ]}
                />
                {/* Thumb/punto indicador */}
                <View
                  style={[
                    styles.progressThumb,
                    { left: `${Math.max(0, Math.min(100, progress * 100))}%` },
                  ]}
                />
              </View>
            </View>

            {/* Tiempos */}
            <View style={styles.timeContainer}>
              <AppText style={styles.timeText}>{formatTime(position)}</AppText>
              <AppText style={styles.timeText}>{formatTime(duration)}</AppText>
            </View>
          </View>

          {/* Controles de reproducción */}
          <View style={styles.controls}>
            <TouchableOpacity onPress={onSkipBack} style={styles.controlButton}>
              <Feather name="skip-back" size={32} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={onTogglePlay} style={styles.playButton}>
              <LinearGradient
                colors={[COLORS.secondary, COLORS.tertiary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.playButtonGradient}
              >
                <Feather
                  name={isPlaying ? "pause" : "play"}
                  size={32}
                  color="#fff"
                  style={isPlaying ? {} : { marginLeft: 3 }} // Ajuste visual para el ícono play
                />
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onSkipForward}
              style={styles.controlButton}
            >
              <Feather name="skip-forward" size={32} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  cover: {
    width: 320,
    height: 320,
    borderRadius: 16,
    marginBottom: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  songInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 10,
  },
  songTextContainer: {
    flex: 1,
    alignItems: "flex-start",
  },
  songTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 4,
  },
  artistName: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  likeButton: {
    padding: 12,
    marginLeft: 16,
  },
  progressSection: {
    width: "100%",
    marginBottom: 4,
  },
  progressBarContainer: {
    height: 40,
    justifyContent: "center",
    paddingVertical: 16,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 3,
    position: "relative",
    overflow: "visible",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  progressThumb: {
    position: "absolute",
    top: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#fff",
    transform: [{ translateX: -7 }],
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  timeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 0,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 15,
  },
  controlButton: {
    padding: 8,
  },
  playButton: {
    borderRadius: 35,
    overflow: "hidden",
  },
  playButtonGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: "center",
    justifyContent: "center",
  },
});
