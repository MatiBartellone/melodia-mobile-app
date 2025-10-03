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
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    backgroundColor: "#181f1b",
    borderRadius: 22,
    padding: 32,
    alignItems: "center",
    width: 320,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 2,
    borderColor: COLORS.primary ?? "#1DB954",
  },
  title: {
    color: "#fff",
    fontSize: 22,
    marginTop: 18,
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    color: "#aaa",
    fontSize: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  modalBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primary ?? "#1DB954",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 32,
    alignItems: "center",
  },
  btnText: {
    color: "#fff",
    fontSize: 16,
  },
});