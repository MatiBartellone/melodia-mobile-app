import React from "react";
import { Modal, View, StyleSheet, TouchableOpacity, Dimensions, Image } from "react-native";
import { COLORS } from "@/constants/colors";
import AppText from "../AppText";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView, MotiImage } from "moti";
import { Feather } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

export default function ConfirmModal({
  visible,
  icon,
  title,
  message,
  buttonText = "Continuar",
  onClose,
  coverUri,
}: {
  visible: boolean;
  icon?: React.ReactNode;
  title: string;
  message: string;
  buttonText?: string;
  onClose: () => void;
  coverUri?: string;
}) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.container}>
        {/* Background Gradient */}
        <LinearGradient
          colors={["#000000", "#1a0b2e", "#000000"]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />

        {/* Background Blurred Image (if cover exists) */}
        {coverUri && (
          <MotiImage
            from={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            transition={{ duration: 1000 }}
            source={{ uri: coverUri }}
            style={[StyleSheet.absoluteFill, { width, height }]}
            resizeMode="cover"
            blurRadius={30}
          />
        )}

        <View style={styles.content}>
          {/* Success Icon Animation */}
          <MotiView
            from={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", damping: 12 }}
            style={styles.iconContainer}
          >
            <LinearGradient
              colors={[COLORS.primary ?? "#1DB954", "#1aa34a"]}
              style={styles.iconCircle}
            >
              <Feather name="check" size={40} color="#fff" />
            </LinearGradient>
            {/* Pulse Effect */}
            <MotiView
              from={{ opacity: 0.5, scale: 1 }}
              animate={{ opacity: 0, scale: 2 }}
              transition={{
                loop: true,
                type: "timing",
                duration: 2000,
                repeatReverse: false,
              }}
              style={[styles.pulseCircle, { borderColor: COLORS.primary ?? "#1DB954" }]}
            />
          </MotiView>

          {/* Title & Message */}
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ delay: 300, type: "timing", duration: 500 }}
            style={{ alignItems: "center" }}
          >
            <AppText weight="bold" style={styles.title}>
              {title}
            </AppText>
            <AppText style={styles.message}>{message}</AppText>
          </MotiView>

          {/* Cover Art Card */}
          {coverUri && (
            <MotiView
              from={{ opacity: 0, scale: 0.9, rotate: "-5deg" }}
              animate={{ opacity: 1, scale: 1, rotate: "0deg" }}
              transition={{ delay: 500, type: "spring", damping: 15 }}
              style={styles.coverCard}
            >
              <Image source={{ uri: coverUri }} style={styles.coverImage} />
              <LinearGradient
                colors={["transparent", "rgba(0,0,0,0.4)"]}
                style={StyleSheet.absoluteFill}
              />
            </MotiView>
          )}

          {/* Action Button */}
          <MotiView
            from={{ opacity: 0, translateY: 40 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ delay: 800, type: "spring", damping: 15 }}
            style={styles.bottomContainer}
          >
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.8}
              style={styles.btnWrapper}
            >
              <LinearGradient
                colors={[COLORS.primary ?? "#1DB954", "#1aa34a"]}
                style={styles.mainBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <AppText weight="bold" style={styles.btnText}>
                  {buttonText}
                </AppText>
                <Feather name="arrow-right" size={20} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </MotiView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    width: "100%",
    paddingHorizontal: 32,
    alignItems: "center",
    zIndex: 10,
  },
  iconContainer: {
    marginBottom: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary ?? "#1DB954",
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
    zIndex: 2,
  },
  pulseCircle: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    zIndex: 1,
  },
  title: {
    color: "#fff",
    fontSize: 32,
    marginBottom: 12,
    textAlign: "center",
    fontWeight: "800",
    letterSpacing: 0.5,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  message: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 18,
    marginBottom: 40,
    textAlign: "center",
    lineHeight: 26,
    maxWidth: "90%",
  },
  coverCard: {
    width: 220,
    height: 220,
    borderRadius: 24,
    marginBottom: 50,
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 15 },
    elevation: 20,
    backgroundColor: "#222",
  },
  coverImage: {
    width: "100%",
    height: "100%",
    borderRadius: 24,
  },
  bottomContainer: {
    width: "100%",
    alignItems: "center",
  },
  btnWrapper: {
    width: "100%",
    shadowColor: COLORS.primary ?? "#1DB954",
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  mainBtn: {
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    width: "100%",
  },
  btnText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});