import React from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { COLORS } from "@/constants/colors";
import AppText from "../AppText";
import Feather from "@expo/vector-icons/build/Feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ToastProps = {
  visible: boolean;
  message: string;
  type: "success" | "error" | "neutral";
};

export default function Toast({ visible, message, type }: ToastProps) {
  const insets = useSafeAreaInsets();
  
  if (!visible) return null;
  
  const isNeutral = type === "neutral";
  const PLAYER_BAR_HEIGHT = 24;
  const TAB_BAR_HEIGHT = 48;
  const bottomOffset = TAB_BAR_HEIGHT;
  const toastBottom = bottomOffset + PLAYER_BAR_HEIGHT; // 8px arriba del PlayerBar
  
  return (
    <View style={[
      styles.toast,
      isNeutral ? { bottom: toastBottom } : styles.toastTop,
      { backgroundColor: isNeutral ? "#FFFFFF" : (type === "success" ? COLORS.success : COLORS.error) }
    ]}>
      {!isNeutral && (
        <Feather
          name={type === "error" ? "x-circle" : "check-circle"}
          size={22}
          color="#fff"
          style={{ marginRight: 8 }}
        />
      )}
      <AppText style={[styles.text, isNeutral && styles.textNeutral]}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    height: 56,
    left: 8,
    right: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    zIndex: 9999,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  toastTop: {
    top: 100,
  },
  text: {
    color: "#fff",
    fontSize: 14,
    lineHeight: 18,
  },
  textNeutral: {
    color: "#000",
  },
});