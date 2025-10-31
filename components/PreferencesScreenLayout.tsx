import React, { ReactNode } from "react";
import { View, StyleSheet, ImageBackground } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import NextBtn from "@/components/buttons/NextBtn";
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
        <NextBtn onPress={onContinue} disabled={disabled} style={styles.continueButton}>
          <AppText style={styles.continueText}>{continueText}</AppText>
        </NextBtn>
        <NextBtn onPress={handleSkip} disabled={disabled} style={styles.skipButton}>
          <AppText style={styles.skipText}>{skipText}</AppText>
        </NextBtn>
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
    bottom: 40,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
  },
  continueButton: {
    width: "100%",
    marginBottom: 12,
    backgroundColor: COLORS.melodiaPrimary,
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
  skipText: {
    color: "#999",
    fontSize: 16,
  },
});
