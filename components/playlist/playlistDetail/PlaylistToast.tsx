import React from "react";
import { Animated, StyleSheet, ViewStyle } from "react-native";
import AppText from "@/components/AppText";

interface PlaylistToastProps {
  toast: { visible: boolean; message: string; type: "error" | "success" };
  opacity: Animated.Value;
}

export default function PlaylistToast({ toast, opacity }: PlaylistToastProps) {
  if (!toast.visible) return null;

  const backgroundColor =
    toast.type === "error" ? "#FF4D4F" : "#4CAF50";

  return (
    <Animated.View style={[styles.toast, { backgroundColor, opacity }]}>
      <AppText style={styles.toastText}>{toast.message}</AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    bottom: 40,
    left: 20,
    right: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    zIndex: 999,
    alignItems: "center",
  } as ViewStyle,
  toastText: {
    color: "#fff",
    fontWeight: "600",
    textAlign: "center",
  },
});
