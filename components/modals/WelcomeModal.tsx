import React from "react";
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
} from "react-native";
import AppText from "../AppText";
import { COLORS } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";

interface WelcomeModalProps {
  visible: boolean;
  onClose: () => void;
  userRole: "artist" | "listener";
  username: string;
}

export default function WelcomeModal({
  visible,
  onClose,
  userRole,
  username,
}: WelcomeModalProps) {
  const getWelcomeMessage = () => {
    if (userRole === "artist") {
      return {
        title: "¡Bienvenido a Melodía!",
        subtitle: `Hola ${username}`,
        message:
          "Estás listo para compartir tu música con el mundo. Explora, crea y conecta con tu audiencia.",
      };
    } else {
      return {
        title: "¡Bienvenido a Melodía!",
        subtitle: `Hola ${username}`,
        message:
          "Descubre nueva música, crea tus playlists favoritas y conecta con tus artistas preferidos.",
      };
    }
  };

  const { title, subtitle, message } = getWelcomeMessage();

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <ImageBackground
            source={require("@/assets/images/background-tab.jpg")}
            style={styles.backgroundImage}
            imageStyle={styles.backgroundImageStyle}
          >
            {/* Botón de cerrar */}
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            
            {/* Overlay semi-transparente */}
            <View style={styles.contentOverlay}>
              <View style={styles.content}>
                <AppText weight="bold" style={styles.title}>
                  {title}
                </AppText>
                <AppText weight="medium" style={styles.subtitle}>
                  {subtitle}
                </AppText>
                <AppText style={styles.message}>{message}</AppText>
                <TouchableOpacity style={styles.button} onPress={onClose}>
                  <AppText weight="medium" style={styles.buttonText}>
                    ¡Empezar!
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          </ImageBackground>
        </View>
      </View>
    </Modal>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: width * 0.85,
    borderRadius: 16,
    overflow: "hidden", // Para que el borderRadius funcione con ImageBackground
    borderWidth: 1,
    borderColor: "#333",
  },
  backgroundImage: {
    width: "100%",
    minHeight: 300,
  },
  backgroundImageStyle: {
    borderRadius: 16,
  },
  closeButton: {
    position: "absolute",
    top: 10,
    right: 10,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  contentOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.3)", // Reducí la opacidad de 0.6 a 0.3
    padding: 24,
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 16,
    textAlign: "center",
  },
  message: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  button: {
    backgroundColor: COLORS.textPrimary, // Cambié de COLORS.primary a COLORS.secondary
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 120,
  },
  buttonText: {
    color: COLORS.accent,
    fontSize: 18,
    textAlign: "center",
  },
});