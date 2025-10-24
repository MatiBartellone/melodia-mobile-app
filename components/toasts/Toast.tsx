import React from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { COLORS } from "@/constants/colors";
import AppText from "../AppText";
import Feather from "@expo/vector-icons/build/Feather";

export type ToastProps = {
  visible: boolean;
  message: string;
  type: "success" | "error" | "neutral";
};

export default function Toast({ visible, message, type }: ToastProps) {
  if (!visible) return null;
  return (
    <View style={[
      styles.toast,
      { backgroundColor: type === "success" ? COLORS.success : type === "error" ? COLORS.error : COLORS.neutral }
    ]}>
      <Feather
        name={type === "error" ? "x-circle" : "check-circle"}
        size={22}
        color="#fff"
        style={{ marginRight: 8 }}
      />
      <AppText style={styles.text}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    top: 100,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    zIndex: 9999,
    alignSelf: "center",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  text: {
    color: "#fff",
    fontSize: 14,
  },
});