import React from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import { COLORS } from "@/constants/colors";

type Props = {
  title?: string;
  backgroundColor?: string;
  transparent?: boolean;
  onCancel?: () => void;
  onSave?: () => void;
};

export default function HeaderSaveOrCancelSorting({
  title,
  transparent,
  backgroundColor,
  onCancel,
  onSave,
}: Props) {
  const insets = useSafeAreaInsets();

  const headerStyle = [
    styles.header,
    { paddingTop: insets.top },
    transparent
      ? { backgroundColor: "transparent" }
      : backgroundColor
      ? { backgroundColor }
      : null,
  ];

  return (
    <View style={headerStyle}>
      <View style={styles.innerRow}>
        {/* Botón Cancelar */}
        <TouchableOpacity onPress={onCancel} style={styles.sideBtn}>
          <AppText style={styles.cancelText}>Cancelar</AppText>
        </TouchableOpacity>

        {/* Título (opcional) */}
        {title ? (
          <AppText weight="medium" style={styles.title}>
            {title}
          </AppText>
        ) : (
          <View style={styles.titlePlaceholder} />
        )}

        {/* Botón Guardar */}
        <TouchableOpacity onPress={onSave} style={styles.sideBtn}>
          <AppText style={styles.saveText}>Guardar</AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#131214",
    width: "100%",
  },
  innerRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  sideBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  cancelText: {
    color: "#888",
    fontSize: 16,
  },
  saveText: {
    color: COLORS.secondary,
    fontSize: 16,
  },
  title: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
  },
  titlePlaceholder: {
    flex: 1,
  },
});
