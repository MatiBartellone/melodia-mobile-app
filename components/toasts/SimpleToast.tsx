import React from "react";
import { View, StyleSheet } from "react-native";
import AppText from "../AppText";

type SimpleToastProps = {
  visible: boolean;
  message: string;
  bottom?: number;
};

export default function SimpleToast({ visible, message,bottom=15 }: SimpleToastProps) {
  if (!visible) return null;

  return (
    <View style={[styles.toast,{bottom:bottom}]}>
      <AppText style={styles.text}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    width: "95%",
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 999999,
    alignSelf: "center",
  },
  text: {
    color: "#000",
    fontSize: 14,
    textAlign: "center",
  },
});