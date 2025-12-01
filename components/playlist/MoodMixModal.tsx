import React from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import AppText from "@/components/AppText";
import SlidePanel from "@/components/SlidePanel";
import { COLORS } from "@/constants/colors";

interface MoodMixModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateWithoutAI: () => void;
  onCreateWithAI: () => void;
  isCreating: boolean;
}

export default function MoodMixModal({
  visible,
  onClose,
  onCreateWithoutAI,
  onCreateWithAI,
  isCreating,
}: MoodMixModalProps) {
  return (
    <SlidePanel
      visible={visible}
      onClose={onClose}
      direction="bottom"
    >
      <View style={styles.container}>
        <AppText style={styles.title}>✨ Crear Mood Mix</AppText>
        
        <View style={styles.descriptionContainer}>
          <AppText style={styles.description}>
            Una playlist personalizada que se adapta a tu estado de ánimo.
          </AppText>
          
          <AppText style={styles.aiDescription}>
            💡 <AppText style={styles.aiBold}>Con asistencia de IA:</AppText> Crearemos
            tu Mood Mix con canciones sugeridas basadas en tus artistas favoritos
            y tu historial de reproducción.
          </AppText>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.aiButton]}
            onPress={onCreateWithAI}
            disabled={isCreating}
          >
            {isCreating ? (
              <ActivityIndicator color={COLORS.background} />
            ) : (
              <>
                <AppText style={styles.aiButtonText}>✨ Crear con IA</AppText>
                <AppText style={styles.aiButtonSubtext}>Recomendado</AppText>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.manualButton]}
            onPress={onCreateWithoutAI}
            disabled={isCreating}
          >
            <AppText style={styles.manualButtonText}>
              Crear sin asistencia
            </AppText>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onClose}
          disabled={isCreating}
        >
          <AppText style={styles.cancelText}>Cancelar</AppText>
        </TouchableOpacity>
      </View>
    </SlidePanel>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 8,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 24,
  },
  descriptionContainer: {
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  description: {
    color: COLORS.textSecondary,
    fontSize: 16,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },
  aiDescription: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    backgroundColor: "rgba(138, 43, 226, 0.1)",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(138, 43, 226, 0.3)",
  },
  aiBold: {
    fontWeight: "600",
    color: "#BB86FC",
  },
  buttonContainer: {
    gap: 12,
    marginBottom: 16,
  },
  button: {
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
  },
  aiButton: {
    backgroundColor: "#BB86FC",
  },
  aiButtonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: "600",
  },
  aiButtonSubtext: {
    color: COLORS.background,
    fontSize: 12,
    marginTop: 2,
    opacity: 0.8,
  },
  manualButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
  },
  manualButtonText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "500",
  },
  cancelButton: {
    padding: 12,
    alignItems: "center",
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
});
