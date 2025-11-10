import React, { ReactNode } from "react";
import { View, StyleSheet, ImageBackground, TouchableOpacity, Platform } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "@/constants/colors";

interface PreferencesScreenLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  onContinue: () => void | Promise<void>;
  onSkip?: () => void;
  continueText?: string;
  skipText?: string;
  disabled?: boolean;
}

export default function PreferencesScreenLayout({
  title,
  subtitle,
  children,
  onContinue,
  onSkip,
  continueText = "Continuar",
  skipText = "Omitir",
  disabled = false,
}: PreferencesScreenLayoutProps) {
  const router = useRouter();

  const handleSkip = () => {
    if (onSkip) {
      onSkip();
    } else {
      router.replace("/(tabs)");
    }
  };

  return (
    <ImageBackground
      source={require("../assets/images/tramas/8660.jpg")}
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      
      <View style={styles.header}>
        <AppText style={styles.title}>{title}</AppText>
      </View>

      <View style={styles.contentHeader}>
        <AppText style={styles.subtitle}>{subtitle}</AppText>
      </View>

      <View style={styles.content}>{children}</View>

      {/* Bottom buttons */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onContinue}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={continueText}
          style={styles.primaryWrapper}
        >
          <LinearGradient
            colors={disabled ? ["#6f5aa6", "#6f5aa6"] : ["#7B48D2", "#A36BEF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.continueButton, disabled && styles.continueDisabled]}
          >
            <AppText style={styles.continueText}>{continueText}</AppText>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSkip}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={skipText}
          style={styles.skipTouch}
        >
          <AppText style={styles.skipText}>{skipText}</AppText>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    lineHeight: 40,
  },
  contentHeader: {
    paddingHorizontal: 24,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary || "#999",
    lineHeight: 18,
    marginBottom: 8,
  },
  content: {
    flex: 1,
  },
  bottomContainer: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
  primaryWrapper: {
    width: "100%",
    marginBottom: 12,
  },
  continueButton: {
    width: "100%",
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  continueDisabled: {
    opacity: 0.6,
  },
  continueText: {
    color: "#fff",
    fontSize: 16,
  },
  skipButton: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  skipTouch: {
    alignItems: "center",
    paddingVertical: 6,
  },
  skipText: {
    color: "#999",
    fontSize: 16,
  },
});
