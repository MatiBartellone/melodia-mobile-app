import React from "react";
import { View, TouchableOpacity, Dimensions, StyleSheet } from "react-native";
import AuthScreenLayout from "./AuthScreenLayout";
import { commonAuthStyles } from "../assets/styles/auth.styles";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AppText from "./AppText";
import NextBtn from "@/components/buttons/NextBtn"; // Asegúrate de importar el botón

type Props = {
  children: React.ReactNode;
  style?: any;
  onBackPress?: () => void;
  step?: number;
  totalSteps?: number;
  progress?: number;
  showCreateAccountBtn?: boolean;
  onCreateAccount?: () => void;
  createAccountBtnDisabled?: boolean;
};

export default function OnboardingScreenLayout({
  children,
  style,
  onBackPress,
  step,
  totalSteps = 6,
  progress,
  showCreateAccountBtn = false,
  onCreateAccount,
  createAccountBtnDisabled = false,
}: Props) {
  const router = useRouter();

  const handleBackPress = onBackPress ? onBackPress : () => router.back();

  let computedProgress = 0;
  if (typeof progress === "number") {
    computedProgress = progress;
  } else if (
    typeof step === "number" &&
    typeof totalSteps === "number" &&
    totalSteps > 0
  ) {
    computedProgress = Math.max(0, Math.min(step / totalSteps, 1));
  }

  return (
    <AuthScreenLayout>
      <View style={styles.progressBarContainer}>
        <View
          style={[styles.progressBar, { width: `${computedProgress * 100}%` }]}
        />
      </View>
      <View style={[styles.container, { width: "90%" }]}>
        <TouchableOpacity style={styles.iconWrapper} onPress={handleBackPress}>
          <Feather name="arrow-left" size={30} color="#fff" />
        </TouchableOpacity>
        <AppText weight="medium" style={styles.title}>
          Crear cuenta
        </AppText>
      </View>
      <View
        style={[
          commonAuthStyles.container,
          { width: "90%", justifyContent: "start", paddingVertical: 20 },
          style,
        ]}
      >
        <View style={styles.content}>{children}</View>
      </View>
      {showCreateAccountBtn && (
        <View style={styles.fixedBtnContainer}>
          <NextBtn
            onPress={onCreateAccount ?? (() => {})}
            disabled={createAccountBtnDisabled}
          >
            Crear Cuenta
          </NextBtn>
        </View>
      )}
    </AuthScreenLayout>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  progressBarContainer: {
    width: width * 0.9,
    height: 8,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 4,
    overflow: "hidden",
    alignSelf: "center",
    marginTop: 20,
    marginBottom: 10,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#fff",
    borderRadius: 4,
  },
  container: {
    width: width * 0.9,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  content: {
    width: width * 0.9,
  },
  iconWrapper: {
    position: "absolute",
    left: 0,
  },
  title: {
    color: "#fff",
    fontSize: 18,
  },
  fixedBtnContainer: {
    position: "absolute",
    bottom: 40,
    left: 0,
    width: "100%",
    alignItems: "center",
    backgroundColor: "transparent",
  },
});
