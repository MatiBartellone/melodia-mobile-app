import React, { useRef, useEffect } from "react";
import { Modal, View, StyleSheet, TouchableOpacity, Animated, Easing, ScrollView } from "react-native";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";

export default function OptionsModal({
  visible,
  title,
  onClose,
  children,
  showCloseButton = true,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  showCloseButton?: boolean;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    } else {
      fadeAnim.setValue(0);
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Animated.View style={[styles.modalBg, { opacity: fadeAnim }]}>
        <View style={styles.modalCard}>
          <AppText weight="bold" style={styles.title}>{title}</AppText>
          <ScrollView contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
          {showCloseButton && (
            <TouchableOpacity style={styles.modalBtn} onPress={onClose}>
              <AppText weight="bold" style={styles.btnText}>Cerrar</AppText>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#0f1914",
    borderRadius: 14,
    padding: 16,
    width: "100%",
    maxWidth: 520,
    maxHeight: '80%',
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)'
  },
  title: { color: '#fff', fontSize: 18, marginBottom: 10 },
  body: { gap: 10, paddingBottom: 6 },
  modalBtn: {
    marginTop: 12,
    backgroundColor: COLORS.primary || '#1DB954',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignItems: 'center'
  },
  btnText: { color: '#fff', fontSize: 16 }
});
