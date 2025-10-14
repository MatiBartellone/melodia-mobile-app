import React, { useEffect, useRef } from "react";
import { Modal, View, StyleSheet, TouchableOpacity, Animated, Easing } from "react-native";
import { COLORS } from "@/constants/colors";
import AppText from "../AppText";

export default function ConfirmModal({
  visible,
  icon,
  title,
  message,
  buttonText = "OK",
  onClose,
}: {
  visible: boolean;
  icon: React.ReactNode;
  title: string;
  message: string;
  buttonText?: string;
  onClose: () => void;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    } else {
      fadeAnim.setValue(0);
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none">
      <Animated.View style={[styles.modalBg, { opacity: fadeAnim }]}>
        <View style={styles.modalCard}>
          {icon}
          <AppText weight="bold" style={styles.title}>{title}</AppText>
          <AppText style={styles.message}>{message}</AppText>
          <TouchableOpacity style={styles.modalBtn} onPress={onClose}>
            <AppText weight="bold" style={styles.btnText}>{buttonText}</AppText>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(4,3,34,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    backgroundColor: "#1a0b2e",
    borderRadius: 24,
    padding: 36,
    alignItems: "center",
    width: 340,
    shadowColor: "#6024C0",
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    borderWidth: 1,
    borderColor: "rgba(96, 36, 192, 0.3)",
    elevation: 20,
  },
  title: {
    color: "#fff",
    fontSize: 24,
    marginTop: 20,
    marginBottom: 12,
    textAlign: "center",
    fontWeight: "700",
  },
  message: {
    color: "#bbb",
    fontSize: 16,
    marginBottom: 12,
    textAlign: "center",
    lineHeight: 22,
  },
  modalBtn: {
    marginTop: 24,
    backgroundColor: COLORS.primary ?? "#1DB954",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 36,
    alignItems: "center",
    minWidth: 120,
    shadowColor: COLORS.primary ?? "#1DB954",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  btnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});